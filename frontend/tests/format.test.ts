// 화면 표시 포맷 테스트 / Display formatting tests
// 실행: npm test (Node 내장 테스트, 추가 설치 없음 · Node 22.18 이상)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { score, dateTime, labels, alertKind } from '../src/shared/format.ts';

test('점수는 반올림하지 않고 내림 (80.9 → 80, 정책 경계)', () => {
  assert.equal(score(80.9), '80');
  assert.equal(score(81), '81');
  assert.equal(score(78.2081605), '78');
});
test('부동소수 오차로 81이 80으로 떨어지지 않음', () => {
  assert.equal(score(0.81 * 100), '81');
});
test('점수가 없으면 "점수 없음"', () => {
  assert.equal(score(null), '점수 없음');
});
test('날짜가 없으면 대시', () => {
  assert.equal(dateTime(null), '—');
});
test('날짜는 서울 시간으로 표시', () => {
  assert.match(dateTime('2026-12-23T07:00:00Z'), /26\. 12\. 23\. 오후 4:00:00/);
});
test('판정 코드는 한국어 문구로', () => {
  assert.equal(labels.AUTH_REQUIRED, '추가 인증');
  assert.equal(labels.PASS_VERIFIED, '본인 확인 완료');
});
test('알림 구분: 이메일 인증 실패와 81점 즉시 차단', () => {
  assert.equal(alertKind('EMAIL_OTP_FAILED').cls, 'otp');
  assert.equal(alertKind('HIGH_RISK').cls, 'high');
});
