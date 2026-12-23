// 시스템 상태 판정 테스트 / System status rule tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stateFor, counts, fmtDur, fmtAgo, SLOW_MS } from '../src/features/system/statusRules.ts';

test('2초 이하는 정상, 넘으면 주의', () => {
  assert.equal(stateFor(SLOW_MS), 'ok');
  assert.equal(stateFor(SLOW_MS + 1), 'warn');
});
test('상태별 개수', () => {
  const c = (state: 'ok' | 'warn' | 'down' | 'idle') => ({ key: '', name: '', desc: '', api: '', state, value: '', ms: null, downSince: null });
  assert.deepEqual(counts([c('ok'), c('ok'), c('warn'), c('down'), c('idle')]), { ok: 2, warn: 1, down: 1 });
});
test('중단 시간 문구', () => {
  assert.equal(fmtDur(400), '1초');
  assert.equal(fmtDur(45_000), '45초');
  assert.equal(fmtDur(180_000), '3분');
});
test('마지막 확인 문구', () => {
  assert.equal(fmtAgo(null), '확인 전');
  assert.equal(fmtAgo(Date.now()), '방금 확인');
});
