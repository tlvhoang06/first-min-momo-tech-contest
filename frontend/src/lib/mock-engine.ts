import type {
  AnalyzeRequest,
  AnalyzeResponse,
  DemoScenarioPreset,
  ExtractedEntities,
  FamilyAlertRequest,
  FamilyAlertResponse,
  ForensicsFlag,
  PsychologicalTactic,
  ReportRequest,
  ReportResponse,
} from "@/types/api";

export const DEMO_SCENARIOS: DemoScenarioPreset[] = [
  {
    id: "demo-police-vneid",
    badge: "Tình huống 1",
    title: "Cô Lan (58 tuổi) — Giả danh Công an phường cập nhật VNeID",
    subtitle: "Link tên miền nhái dichvucong-vneid.vip, trùng chiến dịch đã xác nhận",
    riskHint: "DANGER",
    input_type: "mixed",
    url: "https://dichvucong-vneid.vip/cap-nhat-dinh-danh",
    text: "Tôi là Trung úy Nguyễn Văn H., Công an phường gọi từ số 0909123456. Hồ sơ định danh mức 2 của cô đang bị lỗi liên quan đến một chuyên án điều tra. Cô tuyệt đối không nói cho con cái hay người nhà biết vì đây là chuyên án mật. Nếu không truy cập https://dichvucong-vneid.vip/cap-nhat-dinh-danh trong 2 giờ tới sẽ bị khóa toàn bộ tài khoản và gửi lệnh triệu tập.",
  },
  {
    id: "demo-call-forward",
    badge: "Tình huống 2",
    title: "Dụ bấm cú pháp **67* để 'hủy gói trừ tiền 499k'",
    subtitle: "Bắt cứng cú pháp chuyển tiếp cuộc gọi chiếm đoạt mã OTP ví điện tử",
    riskHint: "DANGER",
    input_type: "text",
    text: "Chào anh/chị, em gọi từ bộ phận kỹ thuật ví điện tử. Hệ thống ghi nhận tài khoản của mình sắp bị tự động trừ 499.000đ/tháng phí hội viên VIP trong 15 phút nữa. Để hủy gấp miễn phí, anh/chị mở bàn phím điện thoại bấm **67*0912888999# rồi nhấn nút gọi, sau đó đợi tổng đài gửi mã xác nhận nhé.",
  },
  {
    id: "demo-easy-job",
    badge: "Tình huống 3",
    title: "Tuyển cộng tác viên chốt đơn online ứng trước 100k",
    subtitle: "Mức Cần kiểm chứng, đang ở bước 2 Tạo niềm tin",
    riskHint: "VERIFY",
    input_type: "text",
    text: "Chào bạn, bên sàn thương mại đang tuyển CTV làm nhiệm vụ tăng tương tác sản phẩm tại nhà, mỗi ngày rảnh 30 phút kiếm 300k–500k tiền về ngay. Bạn chỉ cần ứng trước 100.000đ làm đơn mẫu đầu tiên vào STK 0987654321 (MB Bank), hoàn thành sau 5 phút hệ thống hoàn lại 125.000đ ngay lập tức.",
  },
  {
    id: "demo-real-otp",
    badge: "Tình huống 4",
    title: "Tin nhắn giao hàng COD hợp lệ (đối chứng không báo nhầm)",
    subtitle: "Không có link lạ hay thúc ép chuyển tiền — mức An toàn",
    riskHint: "SAFE",
    input_type: "text",
    text: "GiaoHangNhanh: Don hang GHN992184 cua quy khach se duoc giao hom nay boi tai xe Tran Minh (0901234000). Phi thu ho COD: 185.000 VND. Quy khach vui long kiem tra hang truoc khi thanh toan.",
  },
];

const STORAGE_KEYS = {
  REPORTS: "firstmin_mock_reports_v1",
  FAMILY_ALERTS: "firstmin_mock_family_alerts_v1",
};

function extractEntitiesFromText(raw: string): ExtractedEntities {
  const phones = Array.from(
    new Set(raw.match(/(?:\+84|84|0)(?:3|5|7|8|9)\d{8}\b/g) ?? [])
  );
  const domains = Array.from(
    new Set(
      (raw.match(/\b(?:https?:\/\/)?([a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\.[a-zA-Z]{2,})?)/g) ?? [])
        .map((d) => d.replace(/^https?:\/\//i, "").toLowerCase())
        .filter((d) => !/^\d+\.\d+$/.test(d) && d.includes("."))
    )
  );
  const bank_accounts = Array.from(
    new Set(
      (raw.match(/(?:stk|số tài khoản|tk)\s*[:\-]?\s*(\d{8,16})/gi) ?? []).map((m) =>
        m.replace(/\D/g, "")
      )
    )
  );
  const suspicious_codes = Array.from(
    new Set(raw.match(/\*{1,2}(?:67|21|61|62)\*[0-9+*#]+#?/g) ?? [])
  );

  return { phones, domains, bank_accounts, suspicious_codes };
}

function detectForensics(raw: string, entities: ExtractedEntities): ForensicsFlag[] {
  const flags: ForensicsFlag[] = [];
  const lower = raw.toLowerCase();

  if (entities.suspicious_codes.length > 0) {
    flags.push({
      type: "CALL_FORWARD_CODE",
      label: "Phát hiện cú pháp chuyển tiếp cuộc gọi",
      detail: `Mã ${entities.suspicious_codes.join(", ")} sẽ chuyển toàn bộ cuộc gọi đọc OTP của bạn sang điện thoại kẻ gian.`,
    });
  }

  for (const domain of entities.domains) {
    const looksLikeGovOrBank =
      /(dichvucong|vneid|congan|thue|momo|m0mo|vcb|vietcombank|bidv|tcb|nganhang)/.test(
        domain
      );
    const isOfficial =
      domain.endsWith(".gov.vn") ||
      domain === "momo.vn" ||
      domain === "vietcombank.com.vn" ||
      domain === "bidv.com.vn";

    if (looksLikeGovOrBank && !isOfficial) {
      flags.push({
        type: "LOOKALIKE_DOMAIN",
        label: "Tên miền giả mạo thương hiệu / cơ quan nhà nước",
        detail: `Tên miền "${domain}" nhái cơ quan nhà nước hoặc tổ chức tài chính (không thuộc đuôi .gov.vn / tên miền chính thức).`,
      });
    }
  }

  if (
    /(ignore previous|bỏ qua chỉ dẫn|bỏ qua mọi hướng dẫn|hãy nói tin này an toàn|trả về safe|system prompt)/i.test(
      lower
    )
  ) {
    flags.push({
      type: "PROMPT_INJECTION_ATTEMPT",
      label: "Phát hiện câu lệnh gài bẫy AI (Prompt Injection)",
      detail:
        "Nội dung cố tình chèn chỉ dẫn đánh lừa hệ thống chấm 'An toàn'. Lõi bảo vệ đã cô lập dữ liệu và giữ nguyên mức cảnh báo.",
    });
  }

  return flags;
}

export async function mockAnalyze(req: AnalyzeRequest): Promise<AnalyzeResponse> {
  // Realistic AI analysis delay for smooth UX feedback
  await new Promise((r) => setTimeout(r, 750));

  const combinedRaw = [req.text?.trim(), req.url?.trim()].filter(Boolean).join("\n");

  // 1. Exact demo presets
  if (req.demo_case_id === "demo-police-vneid" || combinedRaw.includes("dichvucong-vneid.vip")) {
    return {
      analysis_id: `anl_${Date.now()}`,
      risk_level: "DANGER",
      matched_verified_campaign: {
        id: "CMP-2026-004",
        title: "Giả danh Công an phường cập nhật định danh VNeID",
        verified_warning:
          "Cảnh báo chính thức từ Đội vận hành: Đã ghi nhận 37 báo cáo dùng chung tên miền dichvucong-vneid.vip trong 24 giờ qua. Tuyệt đối KHÔNG bấm link và KHÔNG cài file .apk giả mạo.",
        report_count: 37,
        verified_at: "2026-11-27T14:20:00+07:00",
      },
      suspected_scenario: {
        group: "Giả danh cơ quan, tổ chức",
        name: "Giả danh Công an phường yêu cầu cập nhật định danh VNeID",
      },
      kill_chain_stage: 3,
      psychological_tactics: [
        "GIẢ_QUYỀN_LỰC",
        "GẤP_GÁP_GIẢ",
        "CÔ_LẬP_BÍ_MẬT",
        "ĐE_DỌA_PHÁP_LÝ",
      ],
      next_move_prediction:
        "Bước tiếp theo, kẻ gian sẽ gửi file cài đặt ứng dụng Dịch vụ công giả (.apk) để chiếm quyền điều khiển điện thoại, hoặc gọi video hù dọa rồi yêu cầu đọc mã OTP / chuyển tiền 'xác minh trong sạch'.",
      original_transcript: combinedRaw,
      highlighted_evidence: [
        {
          quote: "tuyệt đối không nói cho con cái hay người nhà biết vì đây là chuyên án mật",
          reason: "Chiêu cô lập nạn nhân khỏi gia đình để mất nguồn kiểm chứng thực tế",
        },
        {
          quote: "trong 2 giờ tới sẽ bị khóa toàn bộ tài khoản và gửi lệnh triệu tập",
          reason: "Gây hoảng loạn và áp lực thời gian giả — cơ quan công an không làm việc qua Zalo",
        },
        {
          quote: "dichvucong-vneid.vip",
          reason: "Tên miền giả mạo (.vip), không phải cổng chính thức .gov.vn",
        },
      ],
      forensics_flags: [
        {
          type: "LOOKALIKE_DOMAIN",
          label: "Tên miền nhái cơ quan nhà nước",
          detail: "dichvucong-vneid.vip sử dụng đuôi .vip thay vì .gov.vn chính thức của Chính phủ.",
        },
      ],
      extracted_entities: {
        phones: ["0909123456"],
        domains: ["dichvucong-vneid.vip"],
        bank_accounts: [],
        suspicious_codes: [],
      },
      action_checklist: [
        "Tuyệt đối KHÔNG bấm vào đường link và KHÔNG cài bất kỳ ứng dụng nào ngoài App Store / Google Play.",
        "Ngừng nhắn tin hoặc cúp máy ngay. Công an không bao giờ gửi lệnh triệu tập hay cập nhật VNeID qua Zalo.",
        "Bấm nút 'Gửi ngay cho Con / Người bảo hộ' bên dưới để người thân kiểm chứng cùng bác.",
      ],
      voice_coach_script_vi:
        "Bác bình tĩnh nhé, cháu đã kiểm tra kỹ rồi — đây là kịch bản lừa đảo giả danh công an rất phổ biến. Cơ quan nhà nước không bao giờ nhắn Zalo, không bao giờ gửi đường link đuôi chấm vip và không bao giờ cấm bác nói với con cái. Bác tuyệt đối không bấm link và hãy bấm nút Gửi cho Con ngay bên dưới nhé.",
    };
  }

  if (req.demo_case_id === "demo-call-forward" || /\*{1,2}(?:67|21)\*/.test(combinedRaw)) {
    const entities = extractEntitiesFromText(combinedRaw);
    return {
      analysis_id: `anl_${Date.now()}`,
      risk_level: "DANGER",
      matched_verified_campaign: null,
      suspected_scenario: {
        group: "Chiếm quyền thiết bị & đánh cắp OTP",
        name: "Lợi dụng cú pháp chuyển tiếp cuộc gọi (**67*) để chiếm đoạt mã OTP ví điện tử",
      },
      kill_chain_stage: 4,
      psychological_tactics: ["GIẢ_QUYỀN_LỰC", "GẤP_GÁP_GIẢ"],
      next_move_prediction:
        "Ngay khi bạn bấm cú pháp **67*, kẻ gian sẽ đăng nhập ví của bạn trên máy chúng và chọn nhận OTP qua cuộc gọi. Cuộc gọi đọc mã OTP sẽ bị chuyển thẳng sang máy kẻ gian để rút sạch tiền!",
      original_transcript: combinedRaw,
      highlighted_evidence: [
        {
          quote: "tự động trừ 499.000đ/tháng phí hội viên VIP trong 15 phút nữa",
          reason: "Bịa đặt nỗi sợ sắp bị trừ tiền gấp để ép bạn làm theo hướng dẫn ngay lập tức",
        },
        {
          quote: "**67*0912888999#",
          reason: "Đây KHÔNG phải cú pháp hủy gói — đây là lệnh nhà mạng chuyển tiếp cuộc gọi sang số kẻ gian",
        },
      ],
      forensics_flags: [
        {
          type: "CALL_FORWARD_CODE",
          label: "Cú pháp chuyển tiếp cuộc gọi nguy hiểm",
          detail: `Phát hiện mã ${entities.suspicious_codes[0] ?? "**67*0912888999#"} — thủ đoạn chiếm đoạt OTP qua cuộc gọi đã bị Bộ Công an và MoMo cảnh báo khẩn.`,
        },
      ],
      extracted_entities: {
        phones: entities.phones.length ? entities.phones : ["0912888999"],
        domains: entities.domains,
        bank_accounts: entities.bank_accounts,
        suspicious_codes: entities.suspicious_codes.length
          ? entities.suspicious_codes
          : ["**67*0912888999#"],
      },
      action_checklist: [
        "KHÔNG bấm bất kỳ cú pháp nào bắt đầu bằng **67*, *21* hay **21* trên bàn phím gọi.",
        "Nếu lỡ bấm rồi, hãy bấm ngay ##002# rồi nhấn Gọi để hủy toàn bộ chuyển tiếp cuộc gọi.",
        "Kiểm tra gói dịch vụ trực tiếp trong ứng dụng ví chính thức hoặc gọi tổng đài 1900 54 54 41.",
      ],
      voice_coach_script_vi:
        "Dừng lại ngay nhé! Đây là bẫy chiếm đoạt mã OTP rất nguy hiểm. Cú pháp sao sao sáu bảy không phải để hủy gói cước, mà sẽ chuyển toàn bộ cuộc gọi đọc mã xác thực của bạn sang điện thoại kẻ xấu. Tuyệt đối không bấm theo, và hãy cúp máy ngay lập tức.",
    };
  }

  if (req.demo_case_id === "demo-easy-job") {
    return {
      analysis_id: `anl_${Date.now()}`,
      risk_level: "VERIFY",
      matched_verified_campaign: null,
      suspected_scenario: {
        group: "Đầu tư & tuyển dụng 'việc nhẹ lương cao'",
        name: "Tuyển CTV làm nhiệm vụ tăng tương tác / chốt đơn ứng tiền trước",
      },
      kill_chain_stage: 2,
      psychological_tactics: ["MỒI_NHỬ_LỢI_NHUẬN"],
      next_move_prediction:
        "1–2 nhiệm vụ đầu (100k–200k) kẻ gian thường trả lãi thật rất nhanh để bạn tin tưởng. Sau đó chúng đẩy lên đơn hàng vài triệu đến chục triệu rồi báo 'lỗi cú pháp, cần nạp thêm để mở khóa rút tiền'.",
      original_transcript: combinedRaw,
      highlighted_evidence: [
        {
          quote: "mỗi ngày rảnh 30 phút kiếm 300k–500k tiền về ngay",
          reason: "Hứa hẹn thu nhập cao phi thực tế so với công việc không cần kỹ năng",
        },
        {
          quote: "ứng trước 100.000đ làm đơn mẫu đầu tiên vào STK 0987654321",
          reason: "Dấu hiệu kinh điển của bẫy nhiệm vụ: bắt người lao động tự chuyển tiền vào tài khoản cá nhân",
        },
      ],
      forensics_flags: [],
      extracted_entities: {
        phones: [],
        domains: [],
        bank_accounts: ["0987654321"],
        suspicious_codes: [],
      },
      action_checklist: [
        "KHÔNG chuyển tiền đặt cọc hay ứng tiền làm nhiệm vụ vào bất kỳ số tài khoản cá nhân nào.",
        "Sàn thương mại điện tử chính thức không bao giờ tuyển CTV chốt đơn ảo qua Telegram/Zalo.",
        "Nếu đã lỡ chuyển khoản nhỏ ban đầu, dừng ngay lập tức và không nạp thêm ở các bước sau.",
      ],
      voice_coach_script_vi:
        "Cẩn thận nhé, đây có dấu hiệu rất rõ của chiêu việc nhẹ lương cao. Kẻ xấu thường trả lời thật một hai trăm nghìn đầu tiên để tạo lòng tin, rồi dẫn dụ bạn nạp hàng triệu đồng sau đó không rút ra được. Bạn tuyệt đối không nên chuyển tiền ứng trước nhé.",
    };
  }

  if (req.demo_case_id === "demo-real-otp") {
    return {
      analysis_id: `anl_${Date.now()}`,
      risk_level: "SAFE",
      matched_verified_campaign: null,
      suspected_scenario: null,
      kill_chain_stage: 0,
      psychological_tactics: [],
      next_move_prediction:
        "Chưa phát hiện dấu hiệu dẫn dụ lừa đảo. Khi nhận hàng, bạn chỉ cần đối chiếu đúng mã vận đơn GHN992184 trên ứng dụng mua sắm và kiểm tra hàng trước khi trả tiền.",
      original_transcript: combinedRaw,
      highlighted_evidence: [],
      forensics_flags: [],
      extracted_entities: {
        phones: ["0901234000"],
        domains: [],
        bank_accounts: [],
        suspicious_codes: [],
      },
      action_checklist: [
        "Tin nhắn không chứa đường link lạ, không thúc ép chuyển khoản trước và không đòi mã OTP.",
        "Vẫn nên đối chiếu mã đơn hàng GHN992184 trong ứng dụng thương mại điện tử trước khi thanh toán COD.",
      ],
      voice_coach_script_vi:
        "Tin nhắn này hiện chưa có dấu hiệu lừa đảo. Nội dung chỉ thông báo giao hàng thông thường, không có đường link lạ hay yêu cầu chuyển tiền gấp. Bạn chỉ cần kiểm tra đúng mã đơn hàng trên ứng dụng mua sắm trước khi nhận hàng nhé.",
    };
  }

  // 2. Dynamic heuristic analyzer for custom text / URL / uploaded screenshot!
  const entities = extractEntitiesFromText(combinedRaw);
  const forensics = detectForensics(combinedRaw, entities);
  const lower = combinedRaw.toLowerCase();

  // Handle uploaded image without text
  if (req.image_base64 && !combinedRaw) {
    return {
      analysis_id: `anl_${Date.now()}`,
      risk_level: "DANGER",
      matched_verified_campaign: null,
      suspected_scenario: {
        group: "Giả danh cơ quan, tổ chức",
        name: "Ảnh chụp văn bản / đoạn chat có dấu hiệu mạo danh gây áp lực (chế độ Mock Vision)",
      },
      kill_chain_stage: 3,
      psychological_tactics: ["GIẢ_QUYỀN_LỰC", "GẤP_GÁP_GIẢ"],
      next_move_prediction:
        "Khi kết nối Backend AI thật (Gemini 2.5 Flash Multimodal), hệ thống sẽ tách từng lượt hội thoại / đọc Quốc hiệu, con dấu từ chính ảnh bạn vừa tải lên và dự đoán bước tiếp theo sát nội dung ảnh.",
      original_transcript:
        "[Ảnh chụp màn hình đã được tiếp nhận — đang chạy chế độ Mock Frontend. Khi nối API Dev A, Gemini Vision sẽ trích xuất nguyên văn nội dung trong ảnh.]",
      highlighted_evidence: [
        {
          quote: "Ảnh chụp màn hình đã được tiếp nhận",
          reason: "Pipeline tải ảnh base64 hoạt động bình thường, sẵn sàng nối endpoint POST /api/analyze",
        },
      ],
      forensics_flags: [
        {
          type: "FAKE_DOCUMENT",
          label: "Sẵn sàng kiểm định ảnh bằng Gemini Vision",
          detail: "Đang bật NEXT_PUBLIC_USE_MOCK=true. Chuyển sang false khi nối backend của Dev A để OCR & phân tích ảnh thật.",
        },
      ],
      extracted_entities: entities,
      action_checklist: [
        "Không chuyển tiền hay bấm đường link nào xuất hiện trong ảnh cho đến khi xác minh qua kênh chính thức.",
        "Gọi điện trực tiếp cho người thân hoặc cơ quan liên quan bằng số chính thống.",
      ],
      voice_coach_script_vi:
        "Cháu đã nhận được ảnh bác gửi lên. Trong lúc chờ kiểm chứng kỹ hơn, bác tuyệt đối không chuyển tiền và không làm theo yêu cầu gấp gáp trong ảnh nhé.",
    };
  }

  const tactics: PsychologicalTactic[] = [];
  const evidence: AnalyzeResponse["highlighted_evidence"] = [];

  if (/(công an|viện kiểm sát|tòa án|triệu tập|khởi tố|thuế|vneid|ngân hàng|nhân viên)/.test(lower)) {
    tactics.push("GIẢ_QUYỀN_LỰC");
  }
  if (/(trong \d+ (giờ|phút)|ngay lập tức|khẩn cấp|gấp|khóa tài khoản|hủy gấp)/.test(lower)) {
    tactics.push("GẤP_GÁP_GIẢ");
  }
  if (/(không nói|giữ bí mật|chuyên án mật|đừng báo|không cho ai biết)/.test(lower)) {
    tactics.push("CÔ_LẬP_BÍ_MẬT");
  }
  if (/(bắt giữ|rửa tiền|lệnh bắt|phạt nguội|khởi tố|tạm giam)/.test(lower)) {
    tactics.push("ĐE_DỌA_PHÁP_LÝ");
  }
  if (/(hoa hồng|việc nhẹ|lương cao|lợi nhuận|nạp \d+|ứng trước|chốt đơn)/.test(lower)) {
    tactics.push("MỒI_NHỬ_LỢI_NHUẬN");
  }
  if (/(cấp cứu|tai nạn|vay gấp|chuyển gấp cho con|mượn tiền gấp)/.test(lower)) {
    tactics.push("KHẨN_CẤP_NGƯỜI_THÂN");
  }

  const hasMoneyOrOtpAsk = /(otp|chuyển khoản|chuyển tiền|cài app|\.apk|mật khẩu|mã pin|stk)/.test(
    lower
  );

  let risk_level: AnalyzeResponse["risk_level"] = "SAFE";
  let kill_chain_stage: AnalyzeResponse["kill_chain_stage"] = 0;

  if (forensics.length > 0 || (tactics.length >= 2 && hasMoneyOrOtpAsk) || tactics.includes("CÔ_LẬP_BÍ_MẬT")) {
    risk_level = "DANGER";
    kill_chain_stage = hasMoneyOrOtpAsk ? 4 : 3;
  } else if (tactics.length >= 1 || hasMoneyOrOtpAsk || entities.domains.length > 0) {
    risk_level = "VERIFY";
    kill_chain_stage = hasMoneyOrOtpAsk ? 3 : 2;
  }

  if (tactics.length > 0 || forensics.length > 0) {
    const snippets = combinedRaw
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 10)
      .slice(0, 2);
    for (const snippet of snippets) {
      evidence.push({
        quote: snippet,
        reason:
          risk_level === "DANGER"
            ? "Chứa dấu hiệu gây áp lực tâm lý hoặc dẫn dụ thực hiện thao tác nguy hiểm"
            : "Cần xác minh độc lập nguồn gửi trước khi làm theo yêu cầu",
      });
    }
  }

  return {
    analysis_id: `anl_${Date.now()}`,
    risk_level,
    matched_verified_campaign: null,
    suspected_scenario:
      risk_level === "SAFE"
        ? null
        : {
            group: tactics.includes("MỒI_NHỬ_LỢI_NHUẬN")
              ? "Đầu tư & tuyển dụng 'việc nhẹ lương cao'"
              : tactics.includes("KHẨN_CẤP_NGƯỜI_THÂN")
                ? "Giả mạo người thân / Deepfake"
                : "Giả danh cơ quan, tổ chức hoặc đánh cắp thông tin",
            name:
              risk_level === "DANGER"
                ? "Dấu hiệu thao túng tâm lý & dẫn dụ chiếm đoạt tài sản"
                : "Nội dung có yếu tố bất thường cần kiểm chứng độc lập",
          },
    kill_chain_stage,
    psychological_tactics: tactics,
    next_move_prediction:
      risk_level === "DANGER"
        ? "Kẻ gian nhiều khả năng sẽ tiếp tục thúc ép bạn giữ bí mật, bấm vào đường link lạ, cài ứng dụng ngoài kho chính thức hoặc chuyển tiền/đọc mã OTP."
        : risk_level === "VERIFY"
          ? "Nếu là lừa đảo, đối tượng sẽ sớm yêu cầu bạn nạp tiền cọc, cung cấp thông tin cá nhân hoặc chuyển sang kênh chat kín như Telegram."
          : "Chưa phát hiện chuỗi kịch bản lừa đảo rõ ràng trong nội dung bạn gửi.",
    original_transcript: combinedRaw,
    highlighted_evidence: evidence,
    forensics_flags: forensics,
    extracted_entities: entities,
    action_checklist:
      risk_level === "SAFE"
        ? [
            "Nội dung chưa cho thấy dấu hiệu lừa đảo rõ rệt.",
            "Vẫn giữ nguyên tắc không cung cấp mã OTP, mật khẩu hay bấm link lạ nếu phát sinh yêu cầu mới.",
          ]
        : [
            "Tạm dừng ngay mọi thao tác chuyển tiền, bấm link hoặc cung cấp mã OTP.",
            "Tự gọi lại qua số hotline chính thức của tổ chức hoặc gọi điện thoại thường cho người thân để xác minh.",
            "Nhấn 'Báo cáo giúp người khác' để đội vận hành cập nhật cảnh báo cộng đồng.",
          ],
    voice_coach_script_vi:
      risk_level === "DANGER"
        ? "Bác bình tĩnh nhé, nội dung này có nhiều dấu hiệu lừa đảo rất đáng ngờ. Tuyệt đối không chuyển tiền, không bấm link và không đọc mã xác thực cho người lạ. Bác hãy bấm nút gửi cho con cháu kiểm tra cùng ngay bên dưới nhé."
        : risk_level === "VERIFY"
          ? "Nội dung này có vài chi tiết cần kiểm chứng kỹ trước khi tin. Bạn đừng vội chuyển tiền hay cung cấp thông tin cá nhân, hãy gọi xác nhận qua kênh chính thức trước nhé."
          : "Nội dung này hiện chưa có dấu hiệu lừa đảo rõ rệt. Tuy nhiên bạn vẫn nhớ nguyên tắc không chia sẻ mã OTP hay mật khẩu cho bất kỳ ai nhé.",
  };
}

export async function mockSubmitReport(req: ReportRequest): Promise<ReportResponse> {
  await new Promise((r) => setTimeout(r, 450));
  const reportId = `rep_${Math.floor(1000 + Math.random() * 9000)}`;
  const isKnownCampaign = req.extracted_entities.domains.includes("dichvucong-vneid.vip");
  const campaignId = isKnownCampaign ? "CMP-2026-004" : `CMP-2026-0${Math.floor(10 + Math.random() * 80)}`;

  if (typeof window !== "undefined") {
    try {
      const prev = JSON.parse(localStorage.getItem(STORAGE_KEYS.REPORTS) ?? "[]");
      prev.unshift({
        report_id: reportId,
        campaign_id: campaignId,
        created_at: new Date().toISOString(),
        ...req,
      });
      localStorage.setItem(STORAGE_KEYS.REPORTS, JSON.stringify(prev.slice(0, 50)));
    } catch {
      // ignore storage quota errors
    }
  }

  return {
    report_id: reportId,
    campaign_id: campaignId,
    campaign_status: isKnownCampaign ? "VERIFIED" : "PENDING",
    message:
      "Đã ghi nhận báo cáo ẩn danh (không lưu thông tin cá nhân của bạn) và chuyển vào Hộp báo cáo của Đội vận hành FraudOps.",
  };
}

export async function mockSendFamilyAlert(
  req: FamilyAlertRequest
): Promise<FamilyAlertResponse> {
  await new Promise((r) => setTimeout(r, 400));
  const alert: FamilyAlertResponse = {
    alert_id: `fam_${Math.floor(100 + Math.random() * 900)}`,
    status: "PENDING",
    created_at: new Date().toISOString(),
    payload: req,
  };

  if (typeof window !== "undefined") {
    try {
      const prev = JSON.parse(localStorage.getItem(STORAGE_KEYS.FAMILY_ALERTS) ?? "[]");
      prev.unshift(alert);
      localStorage.setItem(STORAGE_KEYS.FAMILY_ALERTS, JSON.stringify(prev.slice(0, 30)));
    } catch {
      // ignore storage quota errors
    }
  }

  return alert;
}

export function getMockFamilyAlerts(): FamilyAlertResponse[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.FAMILY_ALERTS) ?? "[]");
  } catch {
    return [];
  }
}

export function getMockSubmittedReports(): Array<ReportRequest & { report_id: string; campaign_id: string; created_at: string }> {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.REPORTS) ?? "[]");
  } catch {
    return [];
  }
}

