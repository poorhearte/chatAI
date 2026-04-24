-- ============================================================
-- Row Level Security (RLS) 정책
-- Supabase Dashboard > SQL Editor에서 스키마 생성 후 실행
-- ============================================================

-- RLS 활성화
alter table public.users                  enable row level security;
alter table public.jobs                   enable row level security;
alter table public.job_messages           enable row level security;
alter table public.applicant_chat_messages enable row level security;
alter table public.notifications          enable row level security;
alter table public.job_histories          enable row level security;
alter table public.login_logs             enable row level security;
alter table public.notices                enable row level security;
alter table public.app_settings           enable row level security;

-- ============================================================
-- users 정책
-- ============================================================
-- 자기 자신만 조회/수정 가능 (관리자는 모두 가능)
create policy "users: 자기 자신 조회" on public.users
  for select using (
    auth.uid()::text = id
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

create policy "users: 자기 자신 수정" on public.users
  for update using (auth.uid()::text = id);

create policy "users: 관리자 전체 조회" on public.users
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

-- ============================================================
-- jobs 정책
-- ============================================================
-- 업체: 자신이 등록한 시공건
-- 기사: 배정된 시공건 + OPEN 상태 시공건
-- 관리자: 모두
create policy "jobs: 업체 자기 시공건" on public.jobs
  for all using (
    company_id = auth.uid()::text
    or assigned_installer_id = auth.uid()::text
    or status = 'OPEN'
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

-- ============================================================
-- job_messages 정책
-- ============================================================
create policy "job_messages: 시공건 참여자만" on public.job_messages
  for all using (
    exists (
      select 1 from public.jobs j
      where j.id = job_id
        and (j.company_id = auth.uid()::text or j.assigned_installer_id = auth.uid()::text)
    )
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

-- ============================================================
-- applicant_chat_messages 정책
-- ============================================================
create policy "applicant_chats: 해당 기사 + 업체만" on public.applicant_chat_messages
  for all using (
    installer_id = auth.uid()::text
    or exists (
      select 1 from public.jobs j
      where j.id = job_id and j.company_id = auth.uid()::text
    )
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

-- ============================================================
-- notifications 정책
-- ============================================================
create policy "notifications: 자기 알림만" on public.notifications
  for all using (
    target_uid = auth.uid()::text
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

-- ============================================================
-- job_histories 정책
-- ============================================================
create policy "job_histories: 시공건 참여자만" on public.job_histories
  for select using (
    exists (
      select 1 from public.jobs j
      where j.id = job_id
        and (
          j.company_id = auth.uid()::text
          or j.assigned_installer_id = auth.uid()::text
        )
    )
    or exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

create policy "job_histories: 시스템 insert" on public.job_histories
  for insert with check (auth.uid() is not null);

-- ============================================================
-- login_logs 정책 (관리자만 조회)
-- ============================================================
create policy "login_logs: 관리자만" on public.login_logs
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

create policy "login_logs: 로그인 시 insert" on public.login_logs
  for insert with check (auth.uid()::text = uid);

-- ============================================================
-- notices 정책
-- ============================================================
create policy "notices: 로그인 유저 조회" on public.notices
  for select using (auth.uid() is not null);

create policy "notices: 관리자만 수정" on public.notices
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );

-- ============================================================
-- app_settings 정책
-- ============================================================
create policy "app_settings: 로그인 유저 조회" on public.app_settings
  for select using (auth.uid() is not null);

create policy "app_settings: 관리자만 수정" on public.app_settings
  for all using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid()::text and 'admin' = any(u.roles)
    )
  );
