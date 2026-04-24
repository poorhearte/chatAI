-- ============================================================
-- 툭탁 Supabase PostgreSQL 스키마
-- Firebase → Supabase 이전용
-- 실행 순서: Supabase Dashboard > SQL Editor에서 이 파일 전체 실행
-- ============================================================

-- UUID 확장 (Supabase 기본 활성화되어 있음)
create extension if not exists "uuid-ossp";

-- ============================================================
-- 1. users
-- ============================================================
create table if not exists public.users (
  id              text primary key,          -- Firebase Auth UID
  email           text not null,
  name            text not null default '',
  phone           text not null default '',
  role            text not null default '',  -- 'admin' | 'company' | 'installer'
  roles           text[] not null default '{}',
  company_name    text not null default '',
  -- 기사 전용
  pref_regions        text[] default '{}',
  blocked_installer_ids  text[] default '{}',
  blocked_by_company_ids text[] default '{}',
  -- 알림 설정
  notif_settings  jsonb default '{}',
  -- 기타
  is_withdrawn    boolean default false,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ============================================================
-- 2. jobs
-- ============================================================
create table if not exists public.jobs (
  id                      text primary key default gen_random_uuid()::text,
  -- 업체 정보
  company_id              text not null references public.users(id) on delete cascade,
  company_name            text not null default '',
  -- 시공 정보
  region_si_gun_gu        text not null default '',
  install_date            text not null default '',  -- 'YYYY-MM-DD'
  customer_name           text default '',
  customer_address_full   text default '',
  customer_phone          text default '',
  shipping_origin         text default '',
  unit_price              numeric default null,
  notes                   text default '',
  job_size                text default '',
  extra_options           text default '',
  is_urgent               boolean default false,
  -- 파일 (URL 또는 base64)
  blueprint_files         text[] default '{}',
  space_photos            text[] default '{}',
  after_photos            text[] default '{}',
  -- 상태
  status                  text not null default 'OPEN',
  -- OPEN | PENDING | ASSIGNED | DONE
  -- CANCEL_REQUESTED_BY_COMPANY | CANCEL_REQUESTED_BY_INSTALLER | CANCELLED
  -- 배정된 기사
  assigned_installer_id   text default null,
  assigned_installer_name text default '',
  assigned_installer_phone text default '',
  approved_at             timestamptz default null,
  -- 신청 중인 기사 (배정 전)
  pending_installer_id    text default null,
  pending_installer_name  text default '',
  pending_installer_phone text default '',
  -- 신청자 목록 (배열)
  applicant_ids           text[] default '{}',
  applicants              jsonb default '[]',   -- [{installerId, installerName, installerPhone, appliedAt}]
  last_reject_reason      text default '',
  -- 시공 완료
  work_time_slot          text default null,
  done_at                 timestamptz default null,
  -- 취소
  cancel_reason           text default null,
  cancel_requested_by     text default null,   -- 'company' | 'installer'
  cancel_requested_at     timestamptz default null,
  cancel_agreed_by        text default null,
  cancel_agreed_at        timestamptz default null,
  -- 정산
  settlement_status       text default 'pending',  -- pending | sent | disputed | confirmed
  settlement_memo         text default '',
  company_settled_at      text default null,        -- 'YYYY-MM-DD'
  installer_confirmed_at  text default null,        -- 'YYYY-MM-DD'
  settlement_confirmed_at timestamptz default null,
  settlement_updated_at   timestamptz default null,
  settlement_updated_by   text default null,
  -- 채팅 읽음 시각
  chat_seen_at_company    timestamptz default null,
  chat_seen_at_installer  timestamptz default null,
  -- 메타
  created_at              timestamptz default now(),
  updated_at              timestamptz default now()
);

-- ============================================================
-- 3. job_messages (jobs/{id}/messages 서브컬렉션 평탄화)
-- ============================================================
create table if not exists public.job_messages (
  id          text primary key default gen_random_uuid()::text,
  job_id      text not null references public.jobs(id) on delete cascade,
  sender_id   text not null,
  sender_name text not null default '',
  sender_role text not null default '',  -- 'company' | 'installer'
  text        text default '',
  image_url   text default null,         -- Storage URL 또는 base64
  created_at  timestamptz default now()
);

-- ============================================================
-- 4. applicant_chat_messages (jobs/{id}/applicantChats/{uid}/messages 평탄화)
-- ============================================================
create table if not exists public.applicant_chat_messages (
  id            text primary key default gen_random_uuid()::text,
  job_id        text not null references public.jobs(id) on delete cascade,
  installer_id  text not null,   -- applicantChats/{installerId}
  sender_id     text not null,
  sender_name   text not null default '',
  sender_role   text not null default '',
  text          text default '',
  created_at    timestamptz default now()
);

-- ============================================================
-- 5. notifications
-- ============================================================
create table if not exists public.notifications (
  id          text primary key default gen_random_uuid()::text,
  target_uid  text not null references public.users(id) on delete cascade,
  type        text not null default '',   -- 'approved' | 'rejected' | 'cancelled' | ...
  message     text not null default '',
  job_id      text default null,
  is_read     boolean default false,
  created_at  timestamptz default now()
);

-- ============================================================
-- 6. job_histories
-- ============================================================
create table if not exists public.job_histories (
  id          text primary key default gen_random_uuid()::text,
  job_id      text not null references public.jobs(id) on delete cascade,
  action      text not null default '',
  actor_uid   text default '',
  actor_name  text default '',
  detail      text default '',
  created_at  timestamptz default now()
);

-- ============================================================
-- 7. login_logs
-- ============================================================
create table if not exists public.login_logs (
  id          text primary key default gen_random_uuid()::text,
  uid         text not null,
  email       text not null default '',
  role        text not null default '',
  device      text not null default '',   -- 'pc' | 'mobile'
  created_at  timestamptz default now()
);

-- ============================================================
-- 8. notices
-- ============================================================
create table if not exists public.notices (
  id          text primary key default gen_random_uuid()::text,
  title       text not null default '',
  content     text not null default '',
  is_pinned   boolean default false,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- ============================================================
-- 9. app_settings (Firestore appSettings/global 단일 문서)
-- ============================================================
create table if not exists public.app_settings (
  id          text primary key default 'global',
  data        jsonb not null default '{}'
);

-- ============================================================
-- 인덱스
-- ============================================================
create index if not exists idx_jobs_company_id         on public.jobs(company_id);
create index if not exists idx_jobs_status             on public.jobs(status);
create index if not exists idx_jobs_install_date       on public.jobs(install_date);
create index if not exists idx_jobs_assigned_installer on public.jobs(assigned_installer_id);
create index if not exists idx_jobs_settlement_status  on public.jobs(settlement_status);
create index if not exists idx_job_messages_job_id     on public.job_messages(job_id);
create index if not exists idx_applicant_chats_job_installer on public.applicant_chat_messages(job_id, installer_id);
create index if not exists idx_notifications_target_uid on public.notifications(target_uid);
create index if not exists idx_notifications_is_read    on public.notifications(target_uid, is_read);
create index if not exists idx_job_histories_job_id     on public.job_histories(job_id);
create index if not exists idx_login_logs_created_at    on public.login_logs(created_at desc);

-- ============================================================
-- updated_at 자동 갱신 트리거
-- ============================================================
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_users_updated_at
  before update on public.users
  for each row execute function public.set_updated_at();

create trigger trg_jobs_updated_at
  before update on public.jobs
  for each row execute function public.set_updated_at();

create trigger trg_notices_updated_at
  before update on public.notices
  for each row execute function public.set_updated_at();
