export type RiskLevel = "SAFE" | "VERIFY" | "DANGER";

export type PsychologicalTactic =
  | "GIẢ_QUYỀN_LỰC"
  | "GẤP_GÁP_GIẢ"
  | "CÔ_LẬP_BÍ_MẬT"
  | "ĐE_DỌA_PHÁP_LÝ"
  | "MỒI_NHỬ_LỢI_NHUẬN"
  | "KHẨN_CẤP_NGƯỜI_THÂN";

export type ForensicsFlagType =
  | "LOOKALIKE_DOMAIN"
  | "CALL_FORWARD_CODE"
  | "MALICIOUS_QR"
  | "FAKE_DOCUMENT"
  | "PROMPT_INJECTION_ATTEMPT";

export interface ForensicsFlag {
  type: ForensicsFlagType;
  label: string;
  detail: string;
}

export interface HighlightedEvidence {
  quote: string;
  reason: string;
}

export interface ExtractedEntities {
  phones: string[];
  domains: string[];
  bank_accounts: string[];
  suspicious_codes: string[];
}

export interface VerifiedCampaignMatch {
  id: string;
  title: string;
  verified_warning: string;
  report_count: number;
  verified_at: string;
}

export interface SuspectedScenario {
  group: string;
  name: string;
}

export interface AnalyzeRequest {
  input_type: "text" | "image" | "link" | "mixed";
  text?: string;
  url?: string;
  image_base64?: string;
  demo_case_id?: string;
}

export interface AnalyzeResponse {
  analysis_id: string;
  risk_level: RiskLevel;
  matched_verified_campaign: VerifiedCampaignMatch | null;
  suspected_scenario: SuspectedScenario | null;
  kill_chain_stage: 0 | 1 | 2 | 3 | 4;
  psychological_tactics: PsychologicalTactic[];
  next_move_prediction: string;
  original_transcript: string;
  highlighted_evidence: HighlightedEvidence[];
  forensics_flags: ForensicsFlag[];
  extracted_entities: ExtractedEntities;
  action_checklist: string[];
  voice_coach_script_vi: string;
}

export interface ReportRequest {
  analysis_id: string;
  raw_content: string;
  suspected_scenario_name: string;
  kill_chain_stage: number;
  extracted_entities: ExtractedEntities;
}

export interface ReportResponse {
  report_id: string;
  campaign_id: string;
  campaign_status: "PENDING" | "VERIFIED";
  message: string;
}

export interface TransferDetails {
  recipient_name: string;
  bank_name: string;
  account_number: string;
  amount_vnd: number;
}

export interface FamilyAlertRequest {
  alert_type: "SCAM_CHECK_SHARE" | "HIGH_RISK_TRANSFER";
  sender_label: string;
  guardian_label: string;
  summary: string;
  risk_level: RiskLevel;
  analysis_id?: string;
  transfer_details?: TransferDetails;
}

export interface FamilyAlertResponse {
  alert_id: string;
  status: "PENDING" | "BLOCKED" | "APPROVED";
  created_at: string;
  guardian_note?: string;
  resolved_at?: string;
  payload?: FamilyAlertRequest;
}

export interface CampaignSummary {
  id: string;
  title: string;
  scenario_group: string;
  status: "PENDING" | "VERIFIED";
  report_count: number;
  velocity_24h: number;
  entities: {
    domains: string[];
    phones: string[];
    bank_accounts: string[];
  };
  ai_dossier_summary: string;
  draft_warning: string;
  verified_warning: string | null;
  updated_at: string;
}

export interface DemoScenarioPreset {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  riskHint: RiskLevel;
  input_type: "text" | "link" | "mixed";
  text: string;
  url?: string;
}

