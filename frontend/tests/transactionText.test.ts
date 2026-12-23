// 거래 화면 문구 테스트 / Transaction text tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reviewReason, labelText } from '../src/features/transactions/transactionText.ts';

test('새 패턴 이유 코드를 문구로', () => {
  assert.equal(reviewReason('NEW_CATEGORY:id_31=chrome 120.0'), '처음 보는 브라우저 값 (chrome 120.0)');
  assert.equal(reviewReason('NEW_CATEGORY:P_emaildomain=x.com'), '처음 보는 P_emaildomain 값 (x.com)');
  assert.equal(reviewReason('OTHER'), 'OTHER');
});
test('사기 확정 여부 문구', () => {
  const t = (label_status: string | null, is_fraud: boolean | null) => ({ label_status, is_fraud }) as never;
  assert.equal(labelText(t('confirmed', true)), '사기 확정');
  assert.equal(labelText(t('confirmed', false)), '정상 확정');
  assert.equal(labelText(t('pending', null)), '미확정');
  assert.equal(labelText(t(null, null)), '제공되지 않음');
});
