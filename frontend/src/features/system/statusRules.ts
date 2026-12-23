/**
 * 시스템 상태 판정 계산 (화면 없음) / System status rules, no UI
 * 응답 시간으로 정상·주의를 나누고, 개수·경과 시간 문구를 만든다. Pure functions, unit-tested.
 */
export type CheckState = 'ok' | 'warn' | 'down' | 'idle';
export type Check = { key: string; name: string; desc: string; api: string; state: CheckState; value: string; ms: number | null; downSince: number | null };
export type SystemStatus = { checks: Check[]; busy: boolean; checkedAt: number | null; recovered: string; run: () => Promise<void> };
/** 이 시간(ms)보다 느리면 주의 / Slower than this is a warning */
export const SLOW_MS = 2000;

/** 응답 시간으로 상태 판정 / State from response time */
export function stateFor(ms: number): CheckState { return ms > SLOW_MS ? 'warn' : 'ok'; }

export function fmtDur(ms: number) { const s = Math.max(1, Math.round(ms / 1000)); return s < 60 ? `${s}초` : `${Math.round(s / 60)}분`; }
export function fmtAgo(t: number | null) { if (!t) return '확인 전'; const s = Math.round((Date.now() - t) / 1000); return s < 5 ? '방금 확인' : s < 60 ? `${s}초 전 확인` : `${Math.round(s / 60)}분 전 확인`; }
export const STATE_TEXT: Record<CheckState, string> = { ok: '● 정상', warn: '● 주의', down: '● 중단', idle: '○ 확인 전' };
export function counts(checks: Check[]) { return { ok: checks.filter(c => c.state === 'ok').length, warn: checks.filter(c => c.state === 'warn').length, down: checks.filter(c => c.state === 'down').length }; }
