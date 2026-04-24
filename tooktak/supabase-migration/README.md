# 툭탁 Firebase → Supabase 이전 가이드

## 준비된 파일

| 파일 | 역할 | 실행 시점 |
|------|------|-----------|
| `01_schema.sql` | Supabase PostgreSQL 테이블 생성 | Phase 1 |
| `02_rls.sql` | Row Level Security 정책 설정 | Phase 1 |
| `03_migrate_data.js` | Firestore 데이터 → Supabase 복사 | Phase 2 |

---

## Phase 1 — Supabase 스키마 셋업

1. Supabase Dashboard 접속
2. **SQL Editor** → `01_schema.sql` 전체 붙여넣기 → 실행
3. **SQL Editor** → `02_rls.sql` 전체 붙여넣기 → 실행
4. **Table Editor**에서 테이블 9개 생성됐는지 확인

---

## Phase 2 — 데이터 이전

### 사전 준비

```bash
# 1. Firebase 서비스 계정 키 다운로드
# Firebase Console > 프로젝트 설정 > 서비스 계정 > 새 비공개 키 생성
# → 다운로드한 파일을 이 폴더에 serviceAccountKey.json 으로 저장

# 2. 03_migrate_data.js 상단 설정값 채우기
# SUPABASE_URL         = Supabase Dashboard > Project Settings > API > Project URL
# SUPABASE_SERVICE_KEY = Supabase Dashboard > Project Settings > API > service_role (secret)

# 3. 패키지 설치
npm install
```

### 실행

```bash
# 먼저 dry-run으로 건수 확인 (실제 저장 안 함)
npm run dry-run

# 이상 없으면 실제 이전
npm run migrate
```

---

## Phase 3 — Auth Lazy Migration

기존 유저 비밀번호는 Firebase scrypt / Supabase bcrypt 방식이 달라 직접 이전 불가.

**전략**: 다음 로그인 시 자동 이전
```
로그인 시도
  → Supabase Auth 먼저 시도
  → 계정 없으면 → Firebase Auth로 검증
  → Firebase 성공 → Supabase에 동일 계정 생성
  → 이후부터 Supabase 사용
```
코드 교체 시 `AuthService.login()` 내부에 적용. 유저 체감 없음.

---

## Phase 4 — 코드 교체 체크리스트

- [ ] Supabase JS SDK import 추가
- [ ] `AuthService.*` 내부 교체 (8곳)
- [ ] `FS.*` 내부 교체 (62곳)
- [ ] `onSnapshot` → Supabase Realtime 교체 (5곳)
- [ ] Firebase Storage → Supabase Storage 교체 (11곳)
- [ ] 필드명 camelCase → snake_case 주의 (DB는 snake_case, JS는 camelCase 유지)

### 필드명 변환 주의사항

```
Firebase (camelCase)          Supabase DB (snake_case)
─────────────────────────     ──────────────────────────
regionSiGunGu             →   region_si_gun_gu
installDate               →   install_date
companyId                 →   company_id
assignedInstallerId       →   assigned_installer_id
settlementStatus          →   settlement_status
cancelRequestedAt         →   cancel_requested_at
... (전체 목록은 03_migrate_data.js 참고)
```

JS 코드는 DB에서 읽은 후 다시 camelCase로 변환하는 헬퍼 함수 하나 만들면 됨.

---

## Phase 5 — 병렬 운영 후 전환

1. Supabase 완전 연결 버전 스테이징 배포
2. 실제 유저 데이터로 주요 기능 전수 테스트
3. 이상 없으면 프로덕션 배포
4. 1주일 모니터링 후 Firebase 프로젝트 종료

> **Firebase는 검증 완료 후에만 종료. 그 전까지 절대 건드리지 않음.**
