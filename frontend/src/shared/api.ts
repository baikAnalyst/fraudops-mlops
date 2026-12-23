export type Transaction = { transaction_id: number; risk_score: number | null; status: string; reason: string; model_version: string | null; policy_version: string | null; authentication: { method: string; status: string; attempt: number; expires_at: string | null } | null; review_reasons?: string[]; review_model_version?: string | null; review_detected_at?: string | null; label_status?: 'pending' | 'confirmed'; is_fraud?: boolean | null; labeled_at?: string | null };
// Alert responses contain the decision snapshot, not model/authentication details.
export type Alert = Pick<Transaction, 'transaction_id' | 'risk_score' | 'status' | 'reason'> & { alert_id: number; created_at: string; read_at: string | null };
export type Dashboard = { risk_detected_count: number; high_risk_blocked_count: number; confirmed_fraud_count: number; unread_alert_count: number };
export type Page<T> = { items: T[]; next_before_id: number | null };
export type User = { username: string; password_change_required?: boolean };
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try { response = await fetch('/api' + path, { ...init, signal: init.signal ?? AbortSignal.timeout(15000), credentials: 'same-origin', headers: { 'Content-Type': 'application/json', ...init.headers } }); } catch { throw new ApiError(0, '서버에 연결할 수 없거나 응답 시간이 초과되었습니다. 다시 시도해 주세요.'); }
  if (!response.ok) { const messages: Record<number, string> = { 401: '세션이 만료되었거나 로그인 정보가 올바르지 않습니다.', 403: '이 작업을 수행할 권한이 없습니다.', 404: '요청한 항목 또는 API를 찾을 수 없습니다.', 409: '요청이 충돌했습니다. 기존 거래를 확인해 주세요.', 422: '입력값을 확인해 주세요.', 503: '서비스가 일시적으로 이용 불가합니다.' }; throw new ApiError(response.status, messages[response.status] || '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'); }
  if (response.status === 204) return undefined as T;
  if (!response.headers.get('content-type')?.includes('application/json')) throw new ApiError(502, 'API 응답 형식이 올바르지 않습니다. 백엔드 연동을 확인해 주세요.');
  return response.json();
}
// 샘플 모드 데이터: 실제 API 응답이 아님.
// 출처: 팀 레포 fraudops-mlops ml/serving/examples/expected_scores.json (커밋 9fddb2e).
//   거래 ID = 해당 요청 파일의 IEEE 원본 TransactionID, risk_score = expected_score x 100 (backend/main.py serialize와 같은 환산).
//   status/reason = backend/main.py choose_action 규칙, policy_version = backend/main.py POLICY_VERSION.
//   model_version은 이 3건에 대해 확인된 값이 없어 null(버전 미확인)로 둔다.
export const SAMPLE_POLICY_VERSION = 'draft-v1-block-81';
export const sampleSources: Record<number, string> = {
  3343244: 'request_high_risk.json · 신원 정보 있는 사기 거래 (isFraud=1)',
  3350152: 'request_with_identity.json · 신원 정보 있는 정상 거래 (isFraud=0)',
  3418703: 'request_no_identity.json · 신원 정보 없는 정상 거래 (isFraud=0)',
};
export const initialTransactions: Transaction[] = [
  { transaction_id: 3343244, risk_score: 0.9997110153040163 * 100, status: 'BLOCKED', reason: 'HIGH_RISK', model_version: null, policy_version: SAMPLE_POLICY_VERSION, authentication: null },
  { transaction_id: 3350152, risk_score: 0.0011193219261604415 * 100, status: 'PROCEED', reason: 'LOW_RISK', model_version: null, policy_version: SAMPLE_POLICY_VERSION, authentication: null },
  { transaction_id: 3418703, risk_score: 0.0003661218258590588 * 100, status: 'PROCEED', reason: 'LOW_RISK', model_version: null, policy_version: SAMPLE_POLICY_VERSION, authentication: null },
];
// 알림 생성 시각은 출처가 없으므로 비워 둔다(화면에는 '—').
export const initialAlerts: Alert[] = [{ ...initialTransactions[0], alert_id: 1, created_at: '', read_at: null }];

export type Api = <T>(path: string, init?: RequestInit) => Promise<T>;
