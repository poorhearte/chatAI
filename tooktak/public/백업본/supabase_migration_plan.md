# tooktaak Supabase 마이그레이션 설계안

> 분석 대상: `public/index.html` (7,695줄) + `public/js/firebase-service.js` (389줄)
> 작성일: 2026-04-10

---

## 1. 현재 Firestore 구조

### 1-1. `users` 컬렉션

문서 ID = Firebase Auth UID

| 필드명 | 타입 | 설명 |
|---|---|---|
| `name` | string | 이름 |
| `email` | string | 이메일 |
| `phone` | string | 전화번호 |
| `role` | string | `'admin'` \| `'company'` \| `'installer'` |
| `roles` | string[] | 다중 역할 배열 (예: `['company','installer']`) |
| `companyName` | string | 업체명 (company 전용) |
| `bio` | string | 한 줄 소개 (installer 전용, 최대 80자) |
| `careerYears` | number | 경력 코드 1~5 (installer 전용) |
| `preferredRegions` | string[] | 선호 시공 지역 배열 (installer 전용) |
| `fcmTokens` | string[] | FCM 푸시 토큰 목록 (arrayUnion/arrayRemove) |
| `notifSettings` | map | 알림 ON/OFF 설정 (아래 세부 참고) |
| `blockedInstallerIds` | string[] | 차단한 기사 UID 목록 (company 전용) |
| `blockedByCompanyIds` | string[] | 차단당한 업체 UID 목록 (installer 전용) |
| `createdAt` | Timestamp | 가입 시각 |

`notifSettings` 맵 내부 키 (boolean, 기본값 true):

| 키 | 설명 | 해당 역할 |
|---|---|---|
| `notif_apply` | 기사 신청 알림 | company |
| `notif_approve` | 배정 승인 알림 | installer |
| `notif_reject` | 신청 거절 알림 | installer |
| `notif_done` | 시공 완료 알림 | company, installer |
| `notif_cancel` | 취소 알림 | company, installer |
| `notif_chat` | 채팅 알림 | company, installer |
| `notif_settle` | 정산 알림 | company, installer |

---

### 1-2. `jobs` 컬렉션

문서 ID = Firestore 자동 생성 ID

#### 기본 필드

| 필드명 | 타입 | 설명 |
|---|---|---|
| `companyId` | string | 업체 UID (FK → users) |
| `companyName` | string | 업체명 (비정규화) |
| `regionSiGunGu` | string | 시공 지역 (시군구) |
| `installDate` | string | 시공 예정일 (YYYY-MM-DD) |
| `customerName` | string | 고객 이름 |
| `customerPhone` | string | 고객 전화번호 |
| `customerAddressFull` | string | 고객 전체 주소 |
| `customerAddress` | string | 고객 주소 (복사 시 별도 필드) |
| `shippingOrigin` | string | 자재 출발지 |
| `unitPrice` | number \| null | 단가 |
| `jobSize` | string \| number | 평수 |
| `notes` | string | 메모 |
| `extraOptions` | string | 추가 옵션 |
| `isUrgent` | boolean | 긴급 여부 |
| `blueprintFiles` | string[] | 도면 파일 URL 배열 (Storage) |
| `spacePhotos` | string[] | 현장 사진 URL 배열 (Storage) |
| `afterPhotos` | string[] | 시공 후 사진 URL 배열 (Storage) |
| `workTimeSlot` | string \| null | 시공 시간대 |
| `status` | string | 상태 코드 (아래 참고) |
| `createdAt` | Timestamp | 등록 시각 |
| `updatedAt` | Timestamp | 수정 시각 |
| `doneAt` | string \| null | 완료일 (YYYY-MM-DD) |
| `copiedFrom` | string \| null | 복사 원본 jobId |

#### 신청자(applicants) 관련

| 필드명 | 타입 | 설명 |
|---|---|---|
| `applicants` | object[] | 신청 기사 배열 (아래 세부) |
| `applicantIds` | string[] | 신청 기사 UID 배열 (쿼리 최적화용) |
| `pendingInstallerId` | string \| null | 구버전 호환 단일 신청자 UID |
| `pendingInstallerName` | string \| null | 구버전 호환 단일 신청자 이름 |
| `pendingInstallerPhone` | string \| null | 구버전 호환 단일 신청자 전화 |

`applicants` 배열 요소 구조:

| 필드명 | 타입 | 설명 |
|---|---|---|
| `installerId` | string | 기사 UID |
| `installerName` | string | 기사 이름 |
| `installerPhone` | string | 기사 전화번호 |
| `bio` | string | 기사 한 줄 소개 |
| `careerYears` | number \| null | 기사 경력 코드 |
| `timeSlot` | string | 희망 시공 시간대 |
| `appliedAt` | string | 신청 일시 (ISO string) |

#### 배정 관련

| 필드명 | 타입 | 설명 |
|---|---|---|
| `assignedInstallerId` | string \| null | 배정된 기사 UID |
| `assignedInstallerName` | string \| null | 배정된 기사 이름 |
| `assignedInstallerPhone` | string \| null | 배정된 기사 전화번호 |
| `approvedAt` | Timestamp \| null | 배정 승인 시각 |
| `lastRejectReason` | string \| null | 마지막 거절 사유 |

#### 취소 관련

| 필드명 | 타입 | 설명 |
|---|---|---|
| `cancelReason` | string \| null | 취소 사유 |
| `cancelRequestedBy` | string \| null | 취소 요청자 (`'company'` \| `'installer'`) |
| `cancelRequestedAt` | string \| null | 취소 요청 일시 (ISO string) |
| `cancelAgreedBy` | string \| null | 취소 동의자 |
| `cancelAgreedAt` | string \| null | 취소 동의 일시 (ISO string) |

#### 정산 관련

| 필드명 | 타입 | 설명 |
|---|---|---|
| `settlementStatus` | string \| null | `'pending'` \| `'sent'` \| `'confirmed'` \| `'disputed'` |
| `settlementMemo` | string \| null | 정산 메모 (계좌/금액 등) |
| `companySettledAt` | string \| null | 업체 송금 완료일 (YYYY-MM-DD) |
| `installerConfirmedAt` | string \| null | 기사 수령 확인일 (YYYY-MM-DD) |
| `settlementConfirmedAt` | Timestamp \| null | 정산 최종 확인 Timestamp |
| `settlementUpdatedAt` | Timestamp \| null | 정산 마지막 수정 Timestamp |
| `settlementUpdatedBy` | string \| null | 정산 수정자 (`'company'` \| `'installer'`) |

#### 채팅 관련 (jobs 문서 직접 필드)

| 필드명 | 타입 | 설명 |
|---|---|---|
| `lastMessage` | string | 마지막 메시지 내용 |
| `lastMessageAt` | Timestamp | 마지막 메시지 시각 |
| `lastMessageBy` | string | 마지막 메시지 발신자 이름 |
| `lastMessageRole` | string | 마지막 메시지 역할 (`'company'` \| `'installer'`) |
| `chatSeenAt_company` | Timestamp | 업체 마지막 채팅 읽음 시각 |
| `chatSeenAt_installer` | Timestamp | 기사 마지막 채팅 읽음 시각 |

#### status 코드 목록

| 값 | 설명 |
|---|---|
| `OPEN` | 배정 대기 중 |
| `PENDING` | 구버전 단일 신청자 승인 대기 |
| `ASSIGNED` | 배정 완료 |
| `PENDING_CONFIRM` | 시공 완료 대기 (업체 확인 필요) |
| `DONE` | 시공 완료 |
| `CANCEL_REQUESTED_BY_COMPANY` | 업체 취소 요청 중 |
| `CANCEL_REQUESTED_BY_INSTALLER` | 기사 취소 요청 중 |
| `CANCELLED` | 취소 완료 |

---

### 1-3. `jobs/{jobId}/messages` 서브컬렉션

문서 ID = Firestore 자동 생성 ID (업체 ↔ 기사 채팅)

| 필드명 | 타입 | 설명 |
|---|---|---|
| `text` | string | 메시지 텍스트 |
| `imageUrl` | string | 이미지 URL (Storage) |
| `senderUid` | string | 발신자 UID |
| `senderName` | string | 발신자 이름 |
| `senderRole` | string | 발신자 역할 (`'company'` \| `'installer'`) |
| `createdAt` | Timestamp | 서버 저장 시각 |
| `clientAt` | number | 클라이언트 타임스탬프 (ms, 정렬용) |

---

### 1-4. `jobs/{jobId}/applicantChats/{installerId}/messages` 서브컬렉션

문서 ID = Firestore 자동 생성 ID (업체 ↔ 신청 기사 1:1 사전 채팅)

| 필드명 | 타입 | 설명 |
|---|---|---|
| `text` | string | 메시지 텍스트 |
| `senderId` | string | 발신자 UID |
| `senderName` | string | 발신자 이름 |
| `senderRole` | string | 발신자 역할 |
| `createdAt` | Timestamp | 서버 저장 시각 |

---

### 1-5. `notifications` 컬렉션

문서 ID = Firestore 자동 생성 ID

| 필드명 | 타입 | 설명 |
|---|---|---|
| `targetUid` | string | 수신자 UID |
| `type` | string | 알림 유형 (아래 참고) |
| `message` | string | 알림 메시지 |
| `jobId` | string \| null | 관련 시공건 ID |
| `isRead` | boolean | 읽음 여부 |
| `createdAt` | Timestamp | 생성 시각 |

알림 type 값:

| 값 | 설명 |
|---|---|
| `pick_requested` | 기사 신청 |
| `approved` | 배정 승인 |
| `rejected` | 신청 거절 |
| `cancel_requested` | 취소 요청 |
| `job_done` | 시공 완료 |
| `chat` | 채팅 메시지 |
| `settle` | 정산 관련 |

---

### 1-6. `jobHistories` 컬렉션

문서 ID = Firestore 자동 생성 ID

| 필드명 | 타입 | 설명 |
|---|---|---|
| `jobId` | string | 관련 시공건 ID |
| `action` | string | 변경 액션 이름 |
| `detail` | string | 변경 상세 설명 |
| `actorName` | string | 처리자 이름 |
| `actorRole` | string | 처리자 역할 |
| `actorUid` | string | 처리자 UID |
| `createdAt` | Timestamp | 기록 시각 |

---

### 1-7. `loginLogs` 컬렉션

문서 ID = Firestore 자동 생성 ID

| 필드명 | 타입 | 설명 |
|---|---|---|
| `uid` | string | 로그인 사용자 UID |
| `email` | string | 이메일 |
| `role` | string | 역할 |
| `device` | string | `'mobile'` \| `'pc'` |
| `createdAt` | Timestamp | 로그인 시각 |

---

### 1-8. `notices` 컬렉션

문서 ID = Firestore 자동 생성 ID

| 필드명 | 타입 | 설명 |
|---|---|---|
| `title` | string | 공지 제목 |
| `content` | string | 공지 내용 |
| `important` | boolean | 중요 공지 여부 |
| `createdByName` | string | 작성자 이름 |
| `createdAt` | Timestamp | 작성 시각 |
| `updatedAt` | Timestamp | 수정 시각 |

---

### 1-9. `appSettings` 컬렉션 (단일 문서: `global`)

문서 ID = `'global'`

| 필드명 | 타입 | 설명 |
|---|---|---|
| `autoCleanupEnabled` | boolean | 자동 삭제 기능 활성화 여부 |
| `autoCleanupMonths` | number | 정산 완료 후 삭제까지 개월 수 |

---

## 2. Supabase PostgreSQL 테이블 설계

### 2-1. CREATE TABLE SQL

```sql
-- ============================================================
-- 확장
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- users
-- ============================================================
CREATE TABLE users (
  id              UUID PRIMARY KEY,          -- Firebase Auth UID 대체 (Supabase auth.users.id)
  name            TEXT NOT NULL DEFAULT '',
  email           TEXT NOT NULL,
  phone           TEXT DEFAULT '',
  role            TEXT NOT NULL CHECK (role IN ('admin','company','installer')),
  company_name    TEXT DEFAULT '',           -- company 전용
  bio             TEXT DEFAULT '',           -- installer 전용 (최대 80자)
  career_years    SMALLINT,                  -- installer 전용, 1~5
  preferred_regions TEXT[] DEFAULT '{}',    -- installer 전용
  fcm_tokens      TEXT[] DEFAULT '{}',
  notif_settings  JSONB DEFAULT '{}',        -- {notif_apply,notif_approve,...} boolean map
  blocked_installer_ids TEXT[] DEFAULT '{}', -- company 전용
  blocked_by_company_ids TEXT[] DEFAULT '{}',-- installer 전용
  roles           TEXT[] DEFAULT '{}',       -- 다중 역할 배열
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- jobs
-- ============================================================
CREATE TABLE jobs (
  id                        UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id                UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
  company_name              TEXT DEFAULT '',
  region_si_gun_gu          TEXT DEFAULT '',
  install_date              DATE,
  customer_name             TEXT DEFAULT '',
  customer_phone            TEXT DEFAULT '',
  customer_address_full     TEXT DEFAULT '',
  customer_address          TEXT DEFAULT '',
  shipping_origin           TEXT DEFAULT '',
  unit_price                INTEGER,
  job_size                  TEXT DEFAULT '',
  notes                     TEXT DEFAULT '',
  extra_options             TEXT DEFAULT '',
  is_urgent                 BOOLEAN DEFAULT FALSE,
  blueprint_files           TEXT[] DEFAULT '{}',  -- Storage URL 배열
  space_photos              TEXT[] DEFAULT '{}',  -- Storage URL 배열
  after_photos              TEXT[] DEFAULT '{}',  -- Storage URL 배열
  work_time_slot            TEXT,
  status                    TEXT NOT NULL DEFAULT 'OPEN'
                            CHECK (status IN (
                              'OPEN','PENDING','ASSIGNED','PENDING_CONFIRM','DONE',
                              'CANCEL_REQUESTED_BY_COMPANY','CANCEL_REQUESTED_BY_INSTALLER','CANCELLED'
                            )),
  -- 신청자 (배열형 JSON)
  applicants                JSONB DEFAULT '[]',   -- [{installerId, installerName, installerPhone, bio, careerYears, timeSlot, appliedAt}]
  applicant_ids             TEXT[] DEFAULT '{}',  -- 쿼리 최적화용 UID 배열
  -- 구버전 호환 단일 신청자
  pending_installer_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  pending_installer_name    TEXT,
  pending_installer_phone   TEXT,
  -- 배정
  assigned_installer_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  assigned_installer_name   TEXT,
  assigned_installer_phone  TEXT,
  approved_at               TIMESTAMPTZ,
  last_reject_reason        TEXT,
  -- 취소
  cancel_reason             TEXT,
  cancel_requested_by       TEXT CHECK (cancel_requested_by IN ('company','installer')),
  cancel_requested_at       TIMESTAMPTZ,
  cancel_agreed_by          TEXT,
  cancel_agreed_at          TIMESTAMPTZ,
  -- 정산
  settlement_status         TEXT CHECK (settlement_status IN ('pending','sent','confirmed','disputed')),
  settlement_memo           TEXT,
  company_settled_at        DATE,
  installer_confirmed_at    DATE,
  settlement_confirmed_at   TIMESTAMPTZ,
  settlement_updated_at     TIMESTAMPTZ,
  settlement_updated_by     TEXT CHECK (settlement_updated_by IN ('company','installer')),
  -- 채팅 최신 정보 (비정규화)
  last_message              TEXT,
  last_message_at           TIMESTAMPTZ,
  last_message_by           TEXT,
  last_message_role         TEXT CHECK (last_message_role IN ('company','installer')),
  chat_seen_at_company      TIMESTAMPTZ,
  chat_seen_at_installer    TIMESTAMPTZ,
  -- 기타
  done_at                   DATE,
  copied_from               UUID REFERENCES jobs(id) ON DELETE SET NULL,
  created_at                TIMESTAMPTZ DEFAULT now(),
  updated_at                TIMESTAMPTZ DEFAULT now()
);

-- updated_at 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER jobs_updated_at
  BEFORE UPDATE ON jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- job_messages  (jobs/{id}/messages 서브컬렉션)
-- ============================================================
CREATE TABLE job_messages (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  text        TEXT DEFAULT '',
  image_url   TEXT DEFAULT '',
  sender_uid  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_name TEXT DEFAULT '',
  sender_role TEXT CHECK (sender_role IN ('company','installer')),
  created_at  TIMESTAMPTZ DEFAULT now(),
  client_at   BIGINT        -- 클라이언트 타임스탬프 ms
);

CREATE INDEX idx_job_messages_job_id ON job_messages(job_id);
CREATE INDEX idx_job_messages_created_at ON job_messages(created_at);

-- ============================================================
-- applicant_chat_messages  (jobs/{id}/applicantChats/{installerId}/messages)
-- ============================================================
CREATE TABLE applicant_chat_messages (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id       UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  installer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text         TEXT DEFAULT '',
  sender_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  sender_name  TEXT DEFAULT '',
  sender_role  TEXT CHECK (sender_role IN ('company','installer')),
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_app_chat_job_installer ON applicant_chat_messages(job_id, installer_id);

-- ============================================================
-- notifications
-- ============================================================
CREATE TABLE notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  target_uid  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL,   -- pick_requested, approved, rejected, cancel_requested, job_done, chat, settle
  message     TEXT DEFAULT '',
  job_id      UUID REFERENCES jobs(id) ON DELETE SET NULL,
  is_read     BOOLEAN DEFAULT FALSE,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notifications_target ON notifications(target_uid, is_read);

-- ============================================================
-- job_histories  (jobHistories 컬렉션)
-- ============================================================
CREATE TABLE job_histories (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  job_id      UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  action      TEXT NOT NULL,
  detail      TEXT DEFAULT '',
  actor_name  TEXT DEFAULT '',
  actor_role  TEXT DEFAULT '',
  actor_uid   UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_job_histories_job_id ON job_histories(job_id);

-- ============================================================
-- login_logs
-- ============================================================
CREATE TABLE login_logs (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  uid        UUID REFERENCES users(id) ON DELETE SET NULL,
  email      TEXT DEFAULT '',
  role       TEXT DEFAULT '',
  device     TEXT CHECK (device IN ('mobile','pc')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_login_logs_created_at ON login_logs(created_at DESC);

-- ============================================================
-- notices
-- ============================================================
CREATE TABLE notices (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title           TEXT NOT NULL,
  content         TEXT DEFAULT '',
  important       BOOLEAN DEFAULT FALSE,
  created_by_name TEXT DEFAULT '관리자',
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- ============================================================
-- app_settings  (appSettings/global 단일 문서)
-- ============================================================
CREATE TABLE app_settings (
  id                    SMALLINT PRIMARY KEY DEFAULT 1
                        CHECK (id = 1),           -- 단일 행 강제
  auto_cleanup_enabled  BOOLEAN DEFAULT FALSE,
  auto_cleanup_months   SMALLINT DEFAULT 12
);

INSERT INTO app_settings DEFAULT VALUES ON CONFLICT DO NOTHING;
```

---

### 2-2. 관계도 (ERD 텍스트)

```
users (1) ──< jobs (company_id)
users (1) ──< jobs (assigned_installer_id)
users (1) ──< jobs (pending_installer_id)
jobs  (1) ──< job_messages
jobs  (1) ──< applicant_chat_messages
jobs  (1) ──< job_histories
users (1) ──< notifications (target_uid)
users (1) ──< login_logs
```

---

## 3. Auth 마이그레이션

### 3-1. Firebase Auth → Supabase Auth

| Firebase Auth | Supabase Auth | 비고 |
|---|---|---|
| `auth.currentUser.uid` | `supabase.auth.getUser().data.user.id` | UUID 동일 형식 |
| `createUserWithEmailAndPassword` | `supabase.auth.signUp({ email, password })` | |
| `signInWithEmailAndPassword` | `supabase.auth.signInWithPassword({ email, password })` | |
| `signOut` | `supabase.auth.signOut()` | |
| `onAuthStateChanged` | `supabase.auth.onAuthStateChange(cb)` | |
| `verifyBeforeUpdateEmail` | `supabase.auth.updateUser({ email })` | 인증 메일 자동 발송 |
| `updatePassword` | `supabase.auth.updateUser({ password })` | |
| `reauthenticateWithCredential` | `supabase.auth.signInWithPassword` 재호출 후 처리 | |
| `sendPasswordResetEmail` | `supabase.auth.resetPasswordForEmail(email)` | |
| `deleteUser` | `supabase.auth.admin.deleteUser(uid)` (서버사이드) | |
| `browserLocalPersistence` | 기본 동작 (localStorage) | |
| `browserSessionPersistence` | `supabase.auth.signIn({ options: { persistSession: false } })` | |

### 3-2. 사용자 문서 동기화

Firebase는 `users/{uid}` Firestore 문서에 추가 정보(name, role 등)를 저장.
Supabase에서는 `users` 테이블에 `id = auth.uid()` 로 연결.

```sql
-- RLS 정책: 자신의 row만 읽기/쓰기
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users: self read"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "users: self update"
  ON users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "admin: full access"
  ON users FOR ALL
  USING (EXISTS (
    SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'
  ));
```

### 3-3. FCM 토큰 처리

`users.fcm_tokens` 배열에 arrayUnion/arrayRemove 패턴을 PostgreSQL로 대체:

```sql
-- 토큰 추가
UPDATE users
SET fcm_tokens = array_append(fcm_tokens, $token)
WHERE id = $uid AND NOT ($token = ANY(fcm_tokens));

-- 토큰 제거 (로그아웃 시)
UPDATE users
SET fcm_tokens = array_remove(fcm_tokens, $token)
WHERE id = $uid;
```

---

## 4. Storage 마이그레이션

### 4-1. Firebase Storage 경로 → Supabase Storage 버킷

| Firebase Storage 경로 | Supabase Bucket | 설명 |
|---|---|---|
| `jobs/blueprints/{timestamp}_{filename}` | `job-files` / `blueprints/` | 도면 파일 |
| `jobs/spaces/{timestamp}_{filename}` | `job-files` / `spaces/` | 현장 사진 |
| `jobs/after/{timestamp}_{filename}` | `job-files` / `after/` | 시공 후 사진 |
| `chat/images/{timestamp}_{filename}` | `chat-images` | 채팅 이미지 |

### 4-2. Supabase Storage 버킷 생성

```sql
-- Supabase Dashboard 또는 API로 생성
-- job-files: 업체/기사가 시공건 관련 파일 업로드 (최대 20MB)
-- chat-images: 채팅 이미지 (최대 20MB, 압축 후 업로드)
```

### 4-3. Storage RLS 정책 (예시)

```sql
-- job-files: 로그인한 사용자 업로드 허용
CREATE POLICY "job files upload"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'job-files' AND auth.role() = 'authenticated');

-- job-files: 로그인한 사용자 조회 허용
CREATE POLICY "job files read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'job-files' AND auth.role() = 'authenticated');
```

### 4-4. 파일 URL 처리

Firebase는 `getDownloadURL`로 영구 URL 반환.
Supabase는 `supabase.storage.from('job-files').getPublicUrl(path)` 사용.

기존 `jobs.blueprint_files`, `space_photos`, `after_photos` 컬럼에 저장된 URL은 마이그레이션 스크립트로 Supabase URL로 교체 필요.

---

## 5. Functions → Edge Functions 전환 목록

### 5-1. 현재 Firebase Functions

| 함수명 | 엔드포인트 | 역할 |
|---|---|---|
| `sendPushNotif` | `https://asia-northeast3-tooktakproject.cloudfunctions.net/sendPushNotif` | FCM 푸시 알림 전송 (Bearer 토큰 인증) |

요청 구조:
```json
{
  "targetUid": "string",
  "title": "string",
  "body": "string",
  "jobId": "string | null"
}
```

### 5-2. Supabase Edge Function 전환

```typescript
// supabase/functions/send-push-notif/index.ts
import { createClient } from '@supabase/supabase-js';

Deno.serve(async (req) => {
  // 1. Bearer 토큰으로 사용자 인증
  // 2. targetUid의 fcm_tokens 조회
  // 3. Firebase Admin SDK 또는 FCM HTTP v1 API로 푸시 발송
  // 4. 결과 반환
});
```

대안으로 Supabase Database Webhook + pg_net 확장을 이용한 푸시 알림도 가능.

---

## 6. 마이그레이션 단계별 계획

### Phase 1: 준비 (1주)
- [ ] Supabase 프로젝트 생성 (region: `ap-northeast-2` 서울)
- [ ] 위 CREATE TABLE SQL 실행
- [ ] RLS 정책 설정
- [ ] Storage 버킷 생성 및 정책 설정

### Phase 2: 데이터 마이그레이션 (1~2주)
- [ ] Firebase Admin SDK로 Firestore 전체 export
- [ ] 마이그레이션 스크립트 작성 (Node.js)
  - users 컬렉션 → users 테이블
  - jobs 컬렉션 → jobs 테이블
  - jobs/{id}/messages → job_messages 테이블
  - jobs/{id}/applicantChats/{installerId}/messages → applicant_chat_messages 테이블
  - notifications → notifications 테이블
  - jobHistories → job_histories 테이블
  - loginLogs → login_logs 테이블
  - notices → notices 테이블
  - appSettings/global → app_settings 테이블
- [ ] Firebase Storage 파일 → Supabase Storage 이전
  - Storage URL 교체 (jobs 테이블 URL 컬럼들)
- [ ] Firebase Auth 사용자 → Supabase Auth 이전
  - `firebase admin auth.listUsers()` 로 전체 추출
  - `supabase admin.auth.importUsers()` 로 일괄 등록 (비밀번호 해시 이전 불가 → 임시 비밀번호 발급 + 이메일 재설정 링크 발송)

### Phase 3: 코드 교체 (2~3주)
- [ ] `public/js/firebase-service.js` → `public/js/supabase-service.js` 동일 인터페이스로 교체
  - `FS` 객체 메서드를 Supabase 클라이언트로 재구현
  - `AuthService` 객체를 Supabase Auth로 재구현
- [ ] `index.html` 내 직접 Firestore 호출 코드 교체
  - `collection(db, 'jobs', jobId)` → Supabase 쿼리
  - `onSnapshot` → Supabase Realtime 구독
- [ ] FCM → Supabase Edge Function + Web Push API

### Phase 4: 실시간(Realtime) 교체
| Firebase | Supabase Realtime |
|---|---|
| `onSnapshot(collection(db,'jobs',jobId,'messages'))` | `supabase.channel('job-messages').on('postgres_changes', ...)` |
| `onSnapshot(doc(db,'jobs',jobId))` | `supabase.channel('job').on('postgres_changes', ...)` |
| `onSnapshot(query(...,'applicantChats',...))` | `supabase.channel('applicant-chat').on('postgres_changes', ...)` |

### Phase 5: 검증 및 컷오버 (1주)
- [ ] 스테이징 환경에서 전체 기능 테스트
- [ ] Firebase → Supabase 트래픽 점진적 전환
- [ ] Firebase 프로젝트 비활성화 (30일 후)

---

## 부록: firebase-service.js → supabase-service.js 메서드 매핑

| FS 메서드 | Supabase 대체 |
|---|---|
| `FS.getUser(uid)` | `supabase.from('users').select('*').eq('id', uid).single()` |
| `FS.setUser(uid, data)` | `supabase.from('users').upsert({ id: uid, ...data })` |
| `FS.updateUser(uid, patch)` | `supabase.from('users').update(patch).eq('id', uid)` |
| `FS.getUsers(roleFilter)` | `supabase.from('users').select('*').eq('role', roleFilter)` |
| `FS.createJob(data)` | `supabase.from('jobs').insert(data).select('id').single()` |
| `FS.getJob(id)` | `supabase.from('jobs').select('*').eq('id', id).single()` |
| `FS.updateJob(id, patch)` | `supabase.from('jobs').update(patch).eq('id', id)` |
| `FS.deleteJob(id)` | `supabase.from('jobs').delete().eq('id', id)` |
| `FS.getAllJobs()` | `supabase.from('jobs').select('*')` |
| `FS.getJobsByCompany(cid)` | `supabase.from('jobs').select('*').eq('company_id', cid)` |
| `FS.getJobsByInstaller(uid)` | `supabase.from('jobs').select('*').or(...)` |
| `FS.getOpenJobs()` | `supabase.from('jobs').select('*').in('status',['OPEN','PENDING'])` |
| `FS.addNotification(data)` | `supabase.from('notifications').insert(data)` |
| `FS.getNotifications(uid)` | `supabase.from('notifications').select('*').eq('target_uid', uid)` |
| `FS.markNotifRead(id)` | `supabase.from('notifications').update({is_read:true}).eq('id',id)` |
| `FS.markAllNotifsRead(uid)` | `supabase.from('notifications').update({is_read:true}).eq('target_uid',uid).eq('is_read',false)` |
| `FS.addHistory(jobId, entry)` | `supabase.from('job_histories').insert({ job_id: jobId, ...entry })` |
| `FS.getHistories(jobId)` | `supabase.from('job_histories').select('*').eq('job_id', jobId)` |
| `FS.saveLoginLog(uid, email, role)` | `supabase.from('login_logs').insert({ uid, email, role, device })` |
| `FS.getLoginLogs(limit)` | `supabase.from('login_logs').select('*').order('created_at', { ascending: false }).limit(limit)` |
| `FS.getAppSettings()` | `supabase.from('app_settings').select('*').eq('id', 1).single()` |
| `FS.saveAppSettings(data)` | `supabase.from('app_settings').update(data).eq('id', 1)` |
| `FS.uploadFile(file, path)` | `supabase.storage.from(bucket).upload(path, file)` |
| `FS.hasAdminAccount()` | `supabase.from('users').select('id').eq('role','admin').limit(1)` |
