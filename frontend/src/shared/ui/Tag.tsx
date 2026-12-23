/**
 * 화면 딱지·출처 표시 / Shared tag and source labels (OpsViews에서 분리)
 * - 대시보드 위 할 일 배너·ML 단계 상태 줄, 재학습 검토, 모델 관리, 드리프트, 시스템 상태·뉴스줄
 * - 딱지: 연결됨(서버 응답) · 예시(문서 숫자, 출처 표시) · 미연동
 * - 예시 숫자 출처: docs/evaluation/seo-data-model.md (서정길), docs/evaluation/kyeongho-comparison-review.md (신경호)
 *   백엔드 검토 전이므로 화면에서 "예시"로만 보여 줌. Document numbers are shown as examples only.
 */
import { type ReactNode } from 'react';

export type TagKind = 'live' | 'example' | 'backend' | 'backtest' | 'sim' | 'assume';
const TAG_TEXT: Record<TagKind, string> = { live: '연결됨', example: '예시', backend: '미연동', backtest: '백테스트', sim: '시뮬레이션', assume: '비용 가정' };

/** 데이터 출처 딱지 / Data source tag */
export function Tag({ kind, title }: { kind: TagKind; title?: string }) {
  return <span className={'o-tag ' + kind} title={title}>{TAG_TEXT[kind]}</span>;
}

/** 출처 줄 / Source line under an example panel */
export function Source({ children }: { children: ReactNode }) { return <p className="o-source">출처 · {children}</p>; }
