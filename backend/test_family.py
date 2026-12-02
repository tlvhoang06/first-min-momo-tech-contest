"""Chạy từ thư mục gốc: python -m unittest discover -s backend -p test_family.py -v"""
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

import app as server


class FamilyFlow(unittest.TestCase):
    def setUp(self):
        # Chạy từng ca nghiệm thu trong một DB riêng, với ba cookie độc lập.
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        database = patch.object(server, "database", Path(folder.name) / "demo.sqlite3")
        database.start()
        self.addCleanup(database.stop)
        server.init_db()
        self.lan, self.minh, self.other = [server.app.test_client() for _ in range(3)]
        self.lan.get("/")
        r = self.lan.post("/api/cases", json={"input_type":"text","text":"Demo bí mật"},
                          headers={"Idempotency-Key":str(uuid4())})
        self.case = r.json["case_id"]
        self.path = "/api/cases/" + self.case
        for client, name in [(self.lan,"lan"), (self.minh,"minh"), (self.other,"other")]:
            r = client.post("/api/family/session",json={"action":"register","name":name,"password":"demo-local-123"})
            self.assertEqual(r.status_code,200)
        self.assertEqual(self.lan.get(self.path).status_code,200)  # Hồ sơ khách theo chủ vào tài khoản.
        fields = {"requested_action":"Chuyển tiền","amount_vnd":2000000,"bank_code":"DEMO","account_number":"00123"}
        r = self.lan.patch(self.path,json={"expected_version":1,"changes":fields})
        self.assertEqual(r.json["case_version"],2)
        self.fields = list(fields)
        r = self.link(self.lan,action="invite",recipient="minh")
        self.code,self.link_id = r.json["invite_code"],r.json["id"]
        self.body = dict(case_id=self.case,case_version=2,link_id=self.link_id,claimed_person="minh",
                         shared_fields=self.fields,excerpt="")

    def link(self, client, **data):
        return client.post("/api/trusted-links",json=data)

    def connect(self):
        # Bên B nhận lời rồi A, B xác nhận riêng qua kênh quen thuộc.
        self.assertEqual(self.link(self.minh,action="accept",code=self.code).json["status"],"ACCEPTED")
        for client, expected in [(self.lan,"ACCEPTED"),(self.minh,"ACTIVE")]:
            self.assertEqual(self.link(client,action="confirm",id=self.link_id).json["status"],expected)

    def send(self, key=None, **overrides):
        return self.lan.post("/api/verifications",json={**self.body,**overrides},
                             headers={"Idempotency-Key":key or str(uuid4())})

    def test_invitation_scope_and_denial(self):
        self.assertEqual(self.send().status_code,409)
        self.assertEqual(self.link(self.other,action="accept",code=self.code).status_code,409)
        self.connect()
        self.assertEqual(self.link(self.minh,action="accept",code=self.code).status_code,409)
        key=str(uuid4())
        first=self.send(key)
        self.assertEqual(first.status_code,201)
        v=first.json["verification"]
        self.assertEqual(self.send(key).json["verification"]["id"],v["id"])
        self.assertEqual(self.send(key,shared_fields=["bank_code"]).status_code,409)
        path="/api/verifications/"+v["id"]
        self.assertEqual(set(v["snapshot"]),set(self.fields))
        self.assertEqual(self.other.get(path).status_code,404)
        self.assertEqual(self.minh.get(self.path).status_code,404)
        for client in [self.lan,self.other]:
            self.assertEqual(client.post(path+"/response",json={"outcome":"DENIED"}).status_code,404)
        self.assertEqual(self.minh.post(path+"/response",json={"outcome":"DENIED"}).status_code,200)
        self.assertEqual(self.minh.post(path+"/response",json={"outcome":"DENIED"}).status_code,200)
        self.assertEqual(self.minh.post(path+"/response",json={"outcome":"UNCLEAR"}).status_code,409)
        self.assertEqual(self.lan.get(path).json["verification"]["outcome"],"DENIED")
        self.assertIn(b"DENIED",self.lan.get("/api/verifications").data)
        self.assertEqual(self.lan.get("/family?case="+self.case).status_code,200)
        with patch("family.time.time",return_value=v["expires_at"]):
            self.assertEqual(self.lan.get(path).json["verification"]["validity"],"EXPIRED")
            self.assertEqual(self.minh.post(path+"/response",json={"outcome":"DENIED"}).status_code,410)

    def test_role_and_lifecycle(self):
        self.connect()
        # Người hỗ trợ không thể gửi phản hồi xác nhận danh tính bằng API.
        support=self.send(claimed_person=None).json["verification"]
        path="/api/verifications/"+support["id"]
        self.assertEqual(self.minh.post(path+"/response",json={"outcome":"MATCHED"}).status_code,422)
        self.assertEqual(self.minh.post(path+"/response",json={"outcome":"ADVICE_ONLY"}).status_code,200)
        check=self.send().json["verification"]
        path="/api/verifications/"+check["id"]
        body=dict(outcome="MATCHED",independent_check_method="Gọi qua số đã lưu",note="Đã đối chiếu chi tiết",checked_fields=self.fields)
        self.assertEqual(self.minh.post(path+"/response",json={**body,"checked_fields":[]}).status_code,422)
        self.assertEqual(self.minh.post(path+"/response",json=body).status_code,200)
        self.lan.patch(self.path,json={"expected_version":2,"changes":{"amount_vnd":100}})
        current=self.lan.get(path).json["verification"]
        self.assertEqual((current["validity"],current["snapshot"]["amount_vnd"]),("SUPERSEDED",2000000))
        self.assertEqual(self.send().status_code,409)
        new=self.send(case_version=3).json["verification"]
        path="/api/verifications/"+new["id"]
        self.assertEqual(self.lan.post(path+"/revoke",json={}).json["verification"]["validity"],"REVOKED")
        self.assertEqual(self.minh.post(path+"/response",json=body).status_code,409)
        self.link(self.minh,action="revoke",id=self.link_id)
        self.assertEqual(self.send(case_version=3).status_code,409)

    def test_expiry_and_response_race(self):
        self.connect()
        v = self.send().json["verification"]
        path = "/api/verifications/" + v["id"]
        # Bắt đầu đúng thời điểm hết hạn: GET và phản hồi dùng cùng giờ server.
        with patch("family.time.time", return_value=v["expires_at"]):
            self.assertEqual(self.minh.get(path).json["verification"]["validity"], "EXPIRED")
            self.assertEqual(self.minh.post(path+"/response",json={"outcome":"DENIED"}).status_code,410)
        def answer(outcome):
            browser = server.app.test_client()  # Hai tab cùng tài khoản sử dụng hai kết nối SQLite.
            browser.set_cookie("firstmin_family", self.minh.get_cookie("firstmin_family").value)
            return browser.post(path+"/response", json={"outcome":outcome}).status_code
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sorted(pool.map(answer, ["DENIED","MISMATCH"])), [200,409])
        # Cắt link khi còn phiếu chờ, từ chối reply về sau và giữ lịch sử cũ.
        pending = self.send().json["verification"]["id"]
        self.link(self.minh, action="revoke", id=self.link_id)
        self.assertEqual(self.minh.post("/api/verifications/"+pending+"/response",json={"outcome":"DENIED"}).status_code,409)
        self.assertIsNotNone(self.lan.get(path).json["verification"]["outcome"])

    def test_login_and_private_case(self):
        # Đăng xuất cắt quyền đọc hồ sơ; đăng nhập lại phục hồi đúng chủ.
        self.lan.post("/api/family/logout",json={})
        self.assertNotEqual(self.lan.get(self.path).status_code,200)
        self.assertEqual(self.lan.get("/api/verifications").status_code,401)
        self.assertEqual(self.lan.post("/api/family/session",json={"action":"login","name":"lan","password":"wrong-password"}).status_code,401)
        self.lan.post("/api/family/session",json={"action":"login","name":"lan","password":"demo-local-123"})
        self.assertEqual(self.lan.get(self.path).status_code,200)
