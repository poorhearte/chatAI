/**
 * 툭탁 Firestore → Supabase 데이터 이전 스크립트
 *
 * ▶ 실행 전 준비:
 *   1. npm install @supabase/supabase-js firebase-admin
 *   2. Firebase Console > 프로젝트 설정 > 서비스 계정 > 새 비공개 키 생성
 *      → serviceAccountKey.json 으로 이 폴더에 저장
 *   3. 아래 SUPABASE_URL, SUPABASE_SERVICE_KEY 채우기
 *      (Supabase Dashboard > Project Settings > API > service_role key)
 *
 * ▶ 실행:
 *   node 03_migrate_data.js
 *
 * ▶ 주의:
 *   - 실제 이전 전에 --dry-run 으로 먼저 확인하세요
 *   - node 03_migrate_data.js --dry-run
 */

import admin from 'firebase-admin';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ── 설정 ──────────────────────────────────────────────────
const SUPABASE_URL         = 'https://YOUR_PROJECT.supabase.co';   // ← 채우기
const SUPABASE_SERVICE_KEY = 'YOUR_SERVICE_ROLE_KEY';              // ← 채우기
const SERVICE_ACCOUNT_PATH = path.join(__dirname, 'serviceAccountKey.json');

const DRY_RUN = process.argv.includes('--dry-run');
// ──────────────────────────────────────────────────────────

// Firebase Admin 초기화
const serviceAccount = JSON.parse(readFileSync(SERVICE_ACCOUNT_PATH, 'utf8'));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

// Supabase 클라이언트 (service_role — RLS 우회)
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Firestore Timestamp → ISO 문자열
function ts(val) {
  if (!val) return null;
  if (val._seconds != null) return new Date(val._seconds * 1000).toISOString();
  if (val.seconds  != null) return new Date(val.seconds  * 1000).toISOString();
  if (val instanceof Date) return val.toISOString();
  return null;
}

function log(msg) { console.log(`[${new Date().toISOString()}] ${msg}`); }
function dryLog(msg) { if (DRY_RUN) console.log(`  [DRY] ${msg}`); }

// ── 공통 upsert ──────────────────────────────────────────
async function upsert(table, rows) {
  if (!rows.length) return;
  if (DRY_RUN) { dryLog(`${table}: ${rows.length}건 upsert 예정`); return; }
  const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' });
  if (error) throw new Error(`${table} upsert 실패: ${error.message}`);
}

// ── 1. users ────────────────────────────────────────────
async function migrateUsers() {
  log('users 이전 시작...');
  const snap = await db.collection('users').get();
  const rows = snap.docs.map(d => {
    const u = d.data();
    return {
      id:                     d.id,
      email:                  u.email           || '',
      name:                   u.name            || '',
      phone:                  u.phone           || '',
      role:                   u.role            || '',
      roles:                  u.roles           || [u.role].filter(Boolean),
      company_name:           u.companyName     || '',
      pref_regions:           u.prefRegions     || [],
      blocked_installer_ids:  u.blockedInstallerIds  || [],
      blocked_by_company_ids: u.blockedByCompanyIds  || [],
      notif_settings:         u.notifSettings   || {},
      is_withdrawn:           u.isWithdrawn     || false,
      created_at:             ts(u.createdAt)   || new Date().toISOString(),
    };
  });
  await upsert('users', rows);
  log(`users ${rows.length}건 완료`);
}

// ── 2. jobs ─────────────────────────────────────────────
async function migrateJobs() {
  log('jobs 이전 시작...');
  const snap = await db.collection('jobs').get();
  const rows = snap.docs.map(d => {
    const j = d.data();
    return {
      id:                       d.id,
      company_id:               j.companyId              || '',
      company_name:             j.companyName            || '',
      region_si_gun_gu:         j.regionSiGunGu          || '',
      install_date:             j.installDate            || '',
      customer_name:            j.customerName           || '',
      customer_address_full:    j.customerAddressFull    || '',
      customer_phone:           j.customerPhone          || '',
      shipping_origin:          j.shippingOrigin         || '',
      unit_price:               j.unitPrice              ?? null,
      notes:                    j.notes                  || '',
      job_size:                 j.jobSize                || '',
      extra_options:            j.extraOptions           || '',
      is_urgent:                j.isUrgent               || false,
      blueprint_files:          j.blueprintFiles         || [],
      space_photos:             j.spacePhotos            || [],
      after_photos:             j.afterPhotos            || [],
      status:                   j.status                 || 'OPEN',
      assigned_installer_id:    j.assignedInstallerId    || null,
      assigned_installer_name:  j.assignedInstallerName  || '',
      assigned_installer_phone: j.assignedInstallerPhone || '',
      approved_at:              ts(j.approvedAt),
      pending_installer_id:     j.pendingInstallerId     || null,
      pending_installer_name:   j.pendingInstallerName   || '',
      pending_installer_phone:  j.pendingInstallerPhone  || '',
      applicant_ids:            j.applicantIds           || [],
      applicants:               j.applicants             || [],
      last_reject_reason:       j.lastRejectReason       || '',
      work_time_slot:           j.workTimeSlot           || null,
      done_at:                  ts(j.doneAt),
      cancel_reason:            j.cancelReason           || null,
      cancel_requested_by:      j.cancelRequestedBy      || null,
      cancel_requested_at:      j.cancelRequestedAt ? new Date(j.cancelRequestedAt).toISOString() : null,
      cancel_agreed_by:         j.cancelAgreedBy         || null,
      cancel_agreed_at:         j.cancelAgreedAt ? new Date(j.cancelAgreedAt).toISOString() : null,
      settlement_status:        j.settlementStatus       || 'pending',
      settlement_memo:          j.settlementMemo         || '',
      company_settled_at:       j.companySettledAt       || null,
      installer_confirmed_at:   j.installerConfirmedAt   || null,
      settlement_confirmed_at:  ts(j.settlementConfirmedAt),
      settlement_updated_at:    ts(j.settlementUpdatedAt),
      settlement_updated_by:    j.settlementUpdatedBy    || null,
      chat_seen_at_company:     ts(j.chatSeenAt_company),
      chat_seen_at_installer:   ts(j.chatSeenAt_installer),
      created_at:               ts(j.createdAt)          || new Date().toISOString(),
      updated_at:               ts(j.updatedAt)          || new Date().toISOString(),
    };
  });
  await upsert('jobs', rows);
  log(`jobs ${rows.length}건 완료`);
  return snap.docs.map(d => d.id);
}

// ── 3. job_messages (서브컬렉션) ─────────────────────────
async function migrateJobMessages(jobIds) {
  log('job_messages 이전 시작...');
  let total = 0;
  for (const jobId of jobIds) {
    const snap = await db.collection('jobs').doc(jobId).collection('messages').get();
    if (snap.empty) continue;
    const rows = snap.docs.map(d => {
      const m = d.data();
      return {
        id:          d.id,
        job_id:      jobId,
        sender_id:   m.senderId   || '',
        sender_name: m.senderName || '',
        sender_role: m.senderRole || '',
        text:        m.text       || '',
        image_url:   m.imageUrl   || null,
        created_at:  ts(m.createdAt) || new Date().toISOString(),
      };
    });
    await upsert('job_messages', rows);
    total += rows.length;
  }
  log(`job_messages 총 ${total}건 완료`);
}

// ── 4. applicant_chat_messages (서브컬렉션) ──────────────
async function migrateApplicantChats(jobIds) {
  log('applicant_chat_messages 이전 시작...');
  let total = 0;
  for (const jobId of jobIds) {
    const installerSnap = await db
      .collection('jobs').doc(jobId)
      .collection('applicantChats').get();
    for (const installerDoc of installerSnap.docs) {
      const installerId = installerDoc.id;
      const msgSnap = await installerDoc.ref.collection('messages').get();
      if (msgSnap.empty) continue;
      const rows = msgSnap.docs.map(d => {
        const m = d.data();
        return {
          id:           d.id,
          job_id:       jobId,
          installer_id: installerId,
          sender_id:    m.senderId   || '',
          sender_name:  m.senderName || '',
          sender_role:  m.senderRole || '',
          text:         m.text       || '',
          created_at:   ts(m.createdAt) || new Date().toISOString(),
        };
      });
      await upsert('applicant_chat_messages', rows);
      total += rows.length;
    }
  }
  log(`applicant_chat_messages 총 ${total}건 완료`);
}

// ── 5. notifications ─────────────────────────────────────
async function migrateNotifications() {
  log('notifications 이전 시작...');
  const snap = await db.collection('notifications').get();
  const rows = snap.docs.map(d => {
    const n = d.data();
    return {
      id:         d.id,
      target_uid: n.targetUid  || '',
      type:       n.type       || '',
      message:    n.message    || '',
      job_id:     n.jobId      || null,
      is_read:    n.isRead     || false,
      created_at: ts(n.createdAt) || new Date().toISOString(),
    };
  });
  await upsert('notifications', rows);
  log(`notifications ${rows.length}건 완료`);
}

// ── 6. job_histories ─────────────────────────────────────
async function migrateHistories() {
  log('job_histories 이전 시작...');
  const snap = await db.collection('jobHistories').get();
  const rows = snap.docs.map(d => {
    const h = d.data();
    return {
      id:         d.id,
      job_id:     h.jobId      || '',
      action:     h.action     || '',
      actor_uid:  h.actorUid   || '',
      actor_name: h.actorName  || '',
      detail:     h.detail     || '',
      created_at: ts(h.createdAt) || new Date().toISOString(),
    };
  });
  await upsert('job_histories', rows);
  log(`job_histories ${rows.length}건 완료`);
}

// ── 7. login_logs ────────────────────────────────────────
async function migrateLoginLogs() {
  log('login_logs 이전 시작...');
  const snap = await db.collection('loginLogs').get();
  const rows = snap.docs.map(d => {
    const l = d.data();
    return {
      id:         d.id,
      uid:        l.uid        || '',
      email:      l.email      || '',
      role:       l.role       || '',
      device:     l.device     || '',
      created_at: ts(l.createdAt) || new Date().toISOString(),
    };
  });
  await upsert('login_logs', rows);
  log(`login_logs ${rows.length}건 완료`);
}

// ── 8. notices ───────────────────────────────────────────
async function migrateNotices() {
  log('notices 이전 시작...');
  const snap = await db.collection('notices').get();
  const rows = snap.docs.map(d => {
    const n = d.data();
    return {
      id:         d.id,
      title:      n.title     || '',
      content:    n.content   || '',
      is_pinned:  n.isPinned  || false,
      created_at: ts(n.createdAt) || new Date().toISOString(),
      updated_at: ts(n.updatedAt) || new Date().toISOString(),
    };
  });
  await upsert('notices', rows);
  log(`notices ${rows.length}건 완료`);
}

// ── 9. app_settings ──────────────────────────────────────
async function migrateAppSettings() {
  log('app_settings 이전 시작...');
  const docSnap = await db.collection('appSettings').doc('global').get();
  if (!docSnap.exists) { log('app_settings: 문서 없음 — 건너뜀'); return; }
  await upsert('app_settings', [{ id: 'global', data: docSnap.data() }]);
  log('app_settings 완료');
}

// ── 메인 ─────────────────────────────────────────────────
async function main() {
  if (DRY_RUN) log('=== DRY RUN 모드: 실제 데이터 변경 없음 ===');
  else         log('=== 실제 이전 시작 ===');

  try {
    await migrateUsers();
    const jobIds = await migrateJobs();
    await migrateJobMessages(jobIds);
    await migrateApplicantChats(jobIds);
    await migrateNotifications();
    await migrateHistories();
    await migrateLoginLogs();
    await migrateNotices();
    await migrateAppSettings();

    log('');
    log('✅ 전체 이전 완료!');
    if (DRY_RUN) log('   --dry-run 이었으므로 실제 저장은 안 됐습니다.');
    else         log('   Supabase Dashboard에서 데이터를 확인해주세요.');
  } catch (e) {
    console.error('❌ 이전 중 오류:', e.message);
    process.exit(1);
  }
}

main();
