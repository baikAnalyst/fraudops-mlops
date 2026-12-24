# 🛡️ FraudOps: 카드 결제 이상거래 관제 콘솔 & 모델 전환 화면

![React](https://img.shields.io/badge/React_19-20232A.svg?logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_5.9-3178C6.svg?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite_7-646CFF.svg?logo=vite&logoColor=white)
![FastAPI](https://img.shields.io/badge/API-FastAPI-009688.svg?logo=fastapi&logoColor=white)
![MLflow](https://img.shields.io/badge/Model-MLflow_Registry-0194E2.svg?logo=mlflow&logoColor=white)
![Tests](https://img.shields.io/badge/Unit_Tests-13_passed-brightgreen.svg)

> **"화면에 뜬 숫자는 어디서 왔는지 말할 수 있어야 한다."**  
> 카드 결제의 사기 위험을 점수로 매겨 추가 인증이나 차단을 적용하는 시스템(FDS)입니다. 그중 **결제 화면, 운영 콘솔, 모델 승격·복구 화면**을 만들고, 실제 API에 연결해 단계마다 응답과 화면을 남겼습니다.  
> 👤 **Frontend · Operations Console 담당**: **백선영 ([@baikAnalyst](https://github.com/baikAnalyst))**

이 문서는 4인 팀 프로젝트 가운데 **백선영이 맡은 부분**(화면 설계·구현, 운영 지표, 거래 재생, 화면과 API 연동 시험)을 정리한 것입니다. 모델 학습, 백엔드, 재학습 자동화, 배포는 팀원이 구현했으며, 전체 내용은 [팀 전체 README](docs/TEAM_README.md)에 있습니다.

---

## 📌 Executive Summary (핵심 결과)

| 항목 | 결과 | 의미 |
| :--- | :---: | :--- |
| **결제부터 관리자 화면까지** | **같은 거래 ID** | 결제 응답, 거래 목록, 알림, 상세가 한 거래로 이어짐 |
| **추가 인증 뒤 거래** | **새로 만들지 않음** | 실제 모델이 78점을 준 거래 #131이 인증 뒤 같은 번호로 진행 |
| **모델 승격과 복구** | **v1 → v2 → v1** | 팀 테스트 환경에서 실제로 전환하고, 콘솔 이력에서 완료 확인 |
| **거래 재생** | **86,636건** | 학습에 쓰지 않은 기간의 거래를 시간순으로 결제 API에 전송하는 화면 |
| **연동 시험 기록** | **19단계** | 로그인, 인증 실패, 세션 만료까지 단계별 응답과 캡처 보관 |
| **성능 표시** | **비용으로 환산** | 놓친 사기와 잘못 막은 결제를 금액으로 비교 |

> 결제는 모두 **모의 결제**입니다. 실제 결제 대행사(PG)와는 연결하지 않았습니다.

![운영 대시보드](frontend/docs/guides/readme-demo/dashboard.png)

<sub>운영 대시보드. 화면 구성을 보여 주는 **샘플 데이터**이며, 샘플일 때는 화면 위에도 그렇게 표시됩니다.</sub>

---

## 🏗️ 1. Architecture

색칠한 부분이 담당 범위입니다.

```mermaid
flowchart LR
    subgraph FE["화면 · React + TypeScript"]
        P["모의 결제<br/>이메일 추가 인증"]
        R["거래 재생"]
        A["운영 콘솔<br/>거래 · 알림 · 드리프트"]
        M["모델 비교<br/>승격 · 복구"]
    end
    X["개발 서버 프록시<br/>인증 키는 여기서만 부착"]
    API["FastAPI<br/>점수 산출 · 판정"]
    DB[("MySQL")]
    W["전환 작업자"]
    REG["MLflow Registry"]
    AF["Airflow 재학습"]
    P --> X
    R --> X
    A --> X
    M --> X
    X --> API
    API --> DB
    API --> AF
    DB --> W
    W --> REG
    classDef mine fill:#1f6feb,stroke:#0b3d91,color:#ffffff
    class P,R,A,M,X mine
```

| 설계 결정 | 이유 |
| :--- | :--- |
| **결제 키는 프록시에서만 붙임** | 브라우저 코드에 키가 들어가면 누구나 꺼내 볼 수 있습니다. |
| **화면이 모델 파일을 직접 바꾸지 않음** | 화면은 요청만 남기고, 전환은 작업자가 순서대로 처리합니다. 누가 왜 바꿨는지도 이력에 남습니다. |
| **평가 수치를 파일 하나에 모음** | 화면마다 숫자를 따로 적으면 서로 어긋납니다. [`backtestResults.ts`](frontend/src/shared/backtestResults.ts) 한 곳에서만 읽습니다. |
| **차트 라이브러리 없이 SVG로 작성** | 비용 곡선처럼 필요한 그림만 직접 그려 의존성을 줄였습니다. |

---

## 💳 2. 결제 한 건은 기록도 한 건

### 2.1 점수에 따라 달라지는 화면

```mermaid
flowchart LR
    S["결제 요청"] --> Q{"위험 점수"}
    Q -->|"0~50"| OK["정상 진행"]
    Q -->|"51~70"| SIG["진행 + 위험 신호 표시"]
    Q -->|"71~80"| OTP["이메일 인증번호"]
    Q -->|"81~100"| NO["즉시 차단"]
    OTP -->|성공| SAME["같은 거래로 진행"]
    OTP -->|"5회 틀림 · 두 번 만료"| NO2["차단 + 관리자 알림"]
```

### 2.2 응답을 못 받았을 때

결제 버튼을 눌렀는데 연결이 끊기면, 결제가 됐는지 알 수 없습니다. 이때 새 결제로 다시 보내면 같은 결제가 두 번 기록될 수 있습니다.

| 상황 | 화면의 처리 |
| :--- | :--- |
| **결과를 받지 못함** | 금액과 요청 키(Idempotency-Key)를 탭에 보관하고, 같은 금액으로 다시 누르면 **같은 키**로 전송 |
| **새로고침** | 키는 탭에 그대로 남고, 마지막 거래의 상태를 다시 불러옴 |
| **요청 자체가 잘못됨 (4xx)** | 키를 버리고 다음 결제는 새 키로 시작 |
| **이전 거래의 응답이 늦게 도착** | 지금 보고 있는 거래가 아니면 무시 |

서버는 같은 키를 같은 거래로 처리합니다. 화면은 그 키를 잃어버리지 않게 합니다. ([`PaymentCheck.tsx`](frontend/src/features/payment/PaymentCheck.tsx))

### 2.3 실제 모델로 확인한 추가 인증

실제 LightGBM v1에 0달러 재현 입력을 보내 78점을 받은 거래 #131의 기록입니다.

| ① 추가 인증 요청 | ② 인증번호 메일 |
| :---: | :---: |
| ![추가 인증 요청](frontend/docs/guides/readme-demo/real-model-otp-1-request.png) | ![인증번호 메일](frontend/docs/guides/readme-demo/real-model-otp-2-mail.png) |
| **③ 같은 거래로 진행** | **④ 관리자 상세에서 확인** |
| ![같은 거래로 진행](frontend/docs/guides/readme-demo/real-model-otp-3-proceed.png) | ![관리자 상세](frontend/docs/guides/readme-demo/real-model-otp-4-admin-131.png) |

---

## 🖥️ 3. 운영 콘솔

| 화면 | 운영자가 하는 일 |
| :--- | :--- |
| **대시보드** | 차단 건수, 읽지 않은 알림, 연결 상태를 한눈에 확인 |
| **거래 · 상세** | 점수, 모델 버전, 정책 버전, 인증 결과를 거래별로 조회 |
| **알림** | 즉시 차단(빨강)과 인증 실패 차단(노랑)을 구분해 읽음 처리 |
| **재학습 검토** | 확정된 거래를 골라 재학습을 요청하고 실행 결과를 확인 |
| **모델 관리** | 교체 조건 5개를 확인하고 승격 또는 복구 요청 |
| **성능 · 비용** | 기준 점수를 옮겨 가며 예상 비용 비교 |
| **드리프트** | 거래 분포가 학습 때와 달라졌는지 확인 |
| **연결 상태** | API와 DB 상태를 30초마다 확인 |
| **거래 재생** | 과거 거래를 시간순으로 보내 판정이 쌓이는 과정을 재현 |

![알림 화면](frontend/docs/evaluation/20-alerts-unread-3-otp-yellow.png)

<sub>테스트 서버에서 만든 알림 3건. 인증 실패 2건(노랑)과 81점 즉시 차단 1건(빨강)을 구분합니다.</sub>

### 86,636건을 브라우저에 올리지 않고 재생하기

원본 CSV를 통째로 브라우저에 보내면 화면이 무거워집니다. 그래서 개발 서버가 **줄마다 시작 위치를 한 번만 기록**해 두고, 화면이 요청한 100건만 잘라 보냅니다. 사기 여부 정답은 결제 API로 보내지 않습니다. ([`replayRows.ts`](frontend/replayRows.ts))

---

## 📏 4. 숫자를 믿을 수 있게 보여 주는 규칙

| 규칙 | 예시 |
| :--- | :--- |
| **출처를 표시** | 실제 API는 `연결됨`, 견본은 `예시`, 확인하지 못한 값은 `미확인` |
| **없는 값은 0으로 바꾸지 않음** | 점수가 없으면 `점수 없음`, 표본이 모자라면 `판정 보류` |
| **점수는 반올림하지 않고 내림** | 80.9점을 81점으로 올리면, 인증 대상이 차단 대상처럼 보입니다 |
| **측정 조건을 함께 표시** | 한 번 잰 응답 시간을 평균이나 p95로 부르지 않음 |

**드리프트 화면에 적용한 예:** 7일 비교 기간의 결제 금액 PSI(분포가 달라진 정도)는 0.8712로 높았습니다. 하지만 비교한 표본이 16건과 107건뿐이라, 화면은 이상으로 단정하지 않고 **판정 보류**로 표시합니다.

![드리프트 7일 화면](frontend/docs/guides/readme-demo/drift-7day.png)

---

## 🔄 5. 모델을 바꾸기 전에 보는 화면

### 5.1 성능을 운영자의 말로

같은 평가 거래 58,731건(사기 2,209건)에서 현재 모델과 후보를 비교합니다. 모델 학습과 평가는 팀원이 했고, 이 결과를 판단할 수 있는 화면으로 만들었습니다.

| 비교 항목 | 현재 v1 | 후보 LightGBM | 차이 |
| :--- | ---: | ---: | ---: |
| 놓친 사기 (71점 미만) | 1,334건 | **1,210건** | 124건 감소 |
| 놓친 사기 금액 | $261,764 | **$249,033** | $12,731 감소 |
| 잘못 차단한 정상 거래 | 170건 | **136건** | 34건 감소 |
| 추가 인증 요청 | 147건 | **117건** | 30건 감소 |

건당 처리 비용이나 손실률 같은 가정은 화면에서 바꿔 다시 계산할 수 있습니다. 비용은 **가정에 따른 예상액**이며 실제 손실액이 아닙니다.

![모델 관리 화면](frontend/docs/guides/readme-demo/models.png)

<sub>모델 관리 화면. 화면 구성을 보여 주는 **샘플 데이터**입니다.</sub>

### 5.2 잘못 누르지 않게

승격과 복구 버튼은 아래 상황에서 꺼지고, **꺼진 이유를 화면에 표시**합니다.

- 등록된 운영 모델(champion)과 실제로 서빙 중인 버전이 다를 때
- 이미 처리 중인 전환 요청이 있을 때
- 되돌아갈 이전 버전이 없을 때
- 사유를 적지 않았거나, 승격 전에 복구 방법을 확인하지 않았을 때

### 5.3 실제 전환 기록

2026-12-21 팀 테스트 환경에서 관리자 API로 전환을 요청하고, 콘솔에서 완료를 확인했습니다.

| 구분 | 버전 | 접수 | 완료 |
| :--- | :---: | :---: | :---: |
| 승격 | v1 → v2 | 16:59:01 | 17:00:40 |
| 복구 | v2 → v1 | 17:00:42 | 17:01:18 |

![전환과 복구 이력](frontend/docs/evaluation/feedback-round-1/captures/model-v2-promotion-v1-rollback.png)

전환 작업과 배포는 팀원이 구현했습니다. ([전환 검증 기록](infrastructure/kubernetes/evidence/backend-team-model-rollout-2026-12-21.md))

---

## 🧪 6. 연동 시험

| 확인한 것 | 결과 | 증거 |
| :--- | :--- | :---: |
| 로그아웃 뒤 접근 | 204 응답 뒤 다시 조회하면 401 | [화면](frontend/docs/evaluation/05-after-logout-me-401.png) |
| 알림에서 상세로 이동 | 같은 거래 #3, 읽음 처리 뒤 미확인 1 → 0 | [화면](frontend/docs/evaluation/04-read-done-detail.png) |
| 인증 만료 뒤 재발송 | 같은 거래 #1로 진행 | [화면](frontend/docs/evaluation/18-email-75-verified-same-id.png) |
| 인증번호 5회 틀림 | 차단 | [화면](frontend/docs/evaluation/19-email-75-wrong-5-blocked.png) |
| 인증 시간 두 번 만료 | 차단 | [화면](frontend/docs/evaluation/19-email-75-expired-twice-blocked.png) |
| 60분 뒤 세션 만료 | 로그인 화면으로 이동하고 자동 조회 중단 | [화면](frontend/docs/evaluation/17-session-expired-alerts-401.png) |
| 없는 거래 조회 | 404 안내 | [화면](frontend/docs/evaluation/15-logged-in-transaction-999999-404.png) |

점수 표시와 상태 문구 규칙은 단위 테스트 13개로 확인합니다. 전체 단계와 시험 환경은 [연동 시험 기록](frontend/docs/evaluation/README.md)에 있습니다.

<details>
<summary><b>이메일 추가 인증 흐름 보기 (GIF)</b></summary>

![이메일 추가 인증 흐름](frontend/docs/evaluation/16-email-otp-flow-fake-server.gif)

화면 흐름을 보여 주려고 가짜 서버로 녹화했습니다. 인증번호는 고정이고 제한 시간은 40초입니다.

</details>

---

## 🚨 7. 연동하면서 고친 문제

| 문제 | 원인 | 해결 |
| :--- | :--- | :--- |
| **로그인 경로 불일치** | 화면은 `/admin/auth/login`, 서버는 `/admin/login`을 사용 | 백엔드 API 명세(OpenAPI)를 기준으로 화면 경로를 통일 |
| **차단된 결제에 인증 표시** | 인증이 없는 81점 차단에도 `PASS_MOCK` 딱지를 붙임 | 인증이 없으면 `인증 없음`으로 표시 |
| **차단 이유를 구분하기 어려움** | 인증 실패와 고위험 차단이 같은 모양으로 보임 | 노란 딱지와 빨간 딱지로 나누고 사유를 함께 표시 |

연결 실패, 응답 지연, 재학습 요청 오류의 처리는 [프론트엔드 예외처리](docs/exception-handling/frontend.md)에 정리했습니다.

---

## ⚠️ 8. 한계

- **모의 결제**이며 실제 결제망과 연결하지 않았습니다.
- 키를 붙이는 프록시는 **로컬 개발용**입니다. 실제 서비스에는 별도의 서버가 필요합니다.
- 비밀번호 변경은 백엔드 API가 없어 화면에서 처리할 수 없습니다.
- 재학습, 모델 전환, 드리프트 화면은 Airflow와 MLflow, 전환 작업자가 켜져 있어야 실제 값을 보여 줍니다.
- 시험은 로컬과 팀 테스트 환경에서 했습니다. 실제 사용자가 몰리는 상황의 성능은 확인하지 않았습니다.

---

## 🚀 9. 실행

```bash
cd frontend
npm ci
npm run dev
```

Node.js 22에서 빌드와 단위 테스트를 확인했습니다. API 주소와 환경변수는 [프론트엔드 README](frontend/README.md)에서 설명합니다.

---

## 📂 10. 저장소 구조와 팀 역할

👤 표시가 담당한 부분입니다.

| 폴더 | 내용 | 담당 |
| :--- | :--- | :--- |
| 👤 [`frontend/`](frontend/) | 모의 결제, 운영 콘솔, 모델 전환 화면, 거래 재생, 연동 시험 | **백선영** |
| [`backend/`](backend/) · [`database/`](database/) | FastAPI 점수 산출과 판정, 거래 DB | 장기욱 (팀장) |
| [`infrastructure/`](infrastructure/) | Docker, Kubernetes 배포 | 장기욱 |
| [`ml/`](ml/) | 데이터 전처리, 최초 모델 학습과 선정 | 서정길 |
| [`airflow/`](airflow/) | 재학습 자동화, 후보 모델 비교 | 신경호 |

데이터: [IEEE-CIS Fraud Detection (Kaggle)](https://www.kaggle.com/competitions/ieee-fraud-detection/data)
