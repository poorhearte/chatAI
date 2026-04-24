// tooktak - 공통 유틸리티 함수
// Firebase 의존성 없는 순수 함수 모음

// 대시보드 기본 정렬: 배정대기·시공완료대기 → 오래된순, 나머지 → 최신순
function sortJobsDefault(jobs) {
  const oldFirst = s => s === STATUS.PENDING || s === STATUS.PENDING_CONFIRM;
  return [...jobs].sort((a, b) => {
    const aOld = oldFirst(a.status);
    const bOld = oldFirst(b.status);
    if (aOld !== bOld) return aOld ? -1 : 1;
    const da = a.installDate || '';
    const db = b.installDate || '';
    return aOld ? da.localeCompare(db) : db.localeCompare(da);
  });
}

// ── UI 색상 상수 (inline style에서 반복 사용되는 시맨틱 색상) ──
const COLORS = {
  // 긴급 (isUrgent)
  URGENT_BG:     '#fef2f2',
  URGENT_TEXT:   '#ef4444',
  URGENT_BORDER: '#fecaca',
  // 완료 지연 (overdue)
  OVERDUE_BG:       '#f0fdf4',
  OVERDUE_TEXT:     '#16a34a',
  OVERDUE_BORDER:   '#bbf7d0',
  OVERDUE_TEXT_DARK:'#15803d',
  // 취소요청
  CANCEL_BG: '#fef2f2',
};

// ── 역할 헬퍼 ──
function hasRole(userData, role) {
  if (!userData) return false;
  if (role === 'admin') {
    return userData.role === 'admin' || (userData.roles || []).includes('admin');
  }
  return userData.role === role || (userData.roles || []).includes(role);
}

function getRoleMismatchMsg(selectedRole) {
  return {
    admin:     '이 계정은 관리자 권한이 없습니다.',
    company:   '이 계정은 업체 권한이 없습니다.',
    installer: '이 계정은 시공기사 권한이 없습니다.',
  }[selectedRole] || '권한이 없습니다.';
}

function getRoleLabel(r) { return { admin:'관리자', company:'업체', installer:'시공기사' }[r] || r; }
function getRoleBadgeClass(r) { return { admin:'badge-admin', company:'badge-company', installer:'badge-installer' }[r] || ''; }

// ── 날짜 / 금액 포맷 ──
function formatDate(d) { if (!d) return ''; if (d?.toDate) d = d.toDate(); const dt = d instanceof Date ? d : new Date(d); return dt.toISOString().split('T')[0]; }
function formatMoney(n) { if (!n && n !== 0) return '-'; const num = Number(n); return isNaN(num) || num === 0 ? '-' : num.toLocaleString('ko-KR') + '원'; }

// ── 시공 상태 헬퍼 ──
function getStatusLabel(s) { return { OPEN:'배정가능', PENDING:'배정승인대기', ASSIGNED:'배정완료', PENDING_CONFIRM:'시공완료 대기', DONE:'시공완료', CANCELLED:'취소', REJECTED:'배정거절', CANCEL_REQUESTED_BY_COMPANY:'취소요청(업체)', CANCEL_REQUESTED_BY_INSTALLER:'취소요청(기사)' }[s] || s; }
function getStatusClass(s) { return { OPEN:'status-open', PENDING:'status-pending', ASSIGNED:'status-assigned', PENDING_CONFIRM:'status-pending-confirm', DONE:'status-done', CANCELLED:'status-cancelled', REJECTED:'status-cancelled', CANCEL_REQUESTED_BY_COMPANY:'status-cancel-req', CANCEL_REQUESTED_BY_INSTALLER:'status-cancel-req' }[s] || ''; }
function getStatusBorderColor(status) {
  return {
    OPEN:'#d97706', PENDING:'#7c3aed', ASSIGNED:'#2563eb',
    PENDING_CONFIRM:'#0ea5e9',
    DONE:'#16a34a', CANCELLED:'#dc2626',
    CANCEL_REQUESTED_BY_COMPANY:'#dc2626',
    CANCEL_REQUESTED_BY_INSTALLER:'#dc2626'
  }[status] || '#94a3b8';
}

// 완료 지연 일수 계산 (ASSIGNED 상태에서 시공일이 지난 경우)
function getOverdueDays(job) {
  if (job.status !== 'ASSIGNED' || !job.installDate) return 0;
  const today = new Date(); today.setHours(0,0,0,0);
  const install = new Date(job.installDate); install.setHours(0,0,0,0);
  const diff = Math.floor((today - install) / 86400000);
  return diff > 0 ? diff : 0;
}

// 완료 지연 배너 HTML 생성 (3일 이상 지났을 때)
function makeOverdueBanner(job, role) {
  const days = getOverdueDays(job);
  if (days < 3) return '';
  const btnHtml = role === 'company'
    ? `<button class="btn btn-success btn-sm" style="white-space:nowrap" onclick="markJobDone('${esc(job.id)}')"><i class="fas fa-check"></i> 완료 처리</button>`
    : '';
  return `<div style="background:#f0fdf4;border-left:4px solid var(--success);padding:12px 16px;font-size:13px;color:#166534;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
    <i class="fas fa-clock" style="font-size:16px;flex-shrink:0"></i>
    <div style="flex:1">
      <strong>시공일로부터 ${days}일이 지났습니다.</strong><br>
      <span style="font-size:12px;color:#15803d">시공이 완료됐다면 완료 처리해주세요.</span>
    </div>
    ${btnHtml}
  </div>`;
}

// ── 정산 헬퍼 ──
function getSettleInfo(job) {
  const s = job.settlementStatus || 'pending';
  const map = {
    pending:   { label:'정산대기',      cls:'s-pending',   icon:'fa-clock' },
    sent:      { label:'업체 송금완료', cls:'s-sent',      icon:'fa-paper-plane' },
    confirmed: { label:'기사 수령확인', cls:'s-confirmed', icon:'fa-check-circle' },
    disputed:  { label:'이견있음',      cls:'s-disputed',  icon:'fa-exclamation-circle' },
  };
  return map[s] || map.pending;
}
function getSettleBadge(job) {
  const info = getSettleInfo(job);
  return `<span class="settle-status ${info.cls}"><i class="fas ${info.icon}"></i>${info.label}</span>`;
}

// ── 알림 헬퍼 ──
function getNotifStyle(type) {
  return {
    pick_requested:   { icon:'fa-hand-paper',      bg:'#eff6ff', color:'var(--primary)'   },
    approved:         { icon:'fa-check-circle',     bg:'#f0fdf4', color:'var(--success)'   },
    rejected:         { icon:'fa-times-circle',     bg:'#fef2f2', color:'var(--danger)'    },
    job_done:         { icon:'fa-flag-checkered',   bg:'#f0fdf4', color:'var(--success)'   },
    settle_sent:      { icon:'fa-paper-plane',      bg:'#eff6ff', color:'var(--primary)'   },
    settle_confirmed: { icon:'fa-check-double',     bg:'#f0fdf4', color:'var(--success)'   },
    settle_disputed:  { icon:'fa-exclamation-circle',bg:'#fef2f2',color:'var(--danger)'   },
  }[type] || { icon:'fa-bell', bg:'#f8fafc', color:'var(--text-muted)' };
}

const NOTIF_TYPE_KEY = {
  pick_requested:   'notif_apply',
  approved:         'notif_approve',
  rejected:         'notif_reject',
  job_done:         'notif_done',
  cancelled:        'notif_cancel',
  cancel_requested: 'notif_cancel',
  settle_sent:      'notif_settle',
  settle_confirmed: 'notif_settle',
  settle_disputed:  'notif_settle',
  chat:             'notif_chat',
};

// ── 유효성 검사 ──
function formatPhoneNumber(value) {
  const nums = value.replace(/\D/g, '').slice(0, 11);
  if (nums.length <= 3) return nums;
  if (nums.length <= 7) return nums.slice(0,3) + '-' + nums.slice(3);
  return nums.slice(0,3) + '-' + nums.slice(3,7) + '-' + nums.slice(7);
}
document.addEventListener('input', function(e) {
  if (e.target.type === 'tel') {
    const cursor = e.target.selectionStart;
    const oldLen = e.target.value.length;
    e.target.value = formatPhoneNumber(e.target.value);
    const diff = e.target.value.length - oldLen;
    e.target.setSelectionRange(cursor + diff, cursor + diff);
  }
});

function isValidPhone(phone) {
  if (!phone) return false;
  const nums = phone.replace(/\D/g, '');
  return /^(010|011|016|017|018|019)\d{7,8}$/.test(nums) || /^02\d{7,8}$/.test(nums) || /^0[3-9]\d{7,8}$/.test(nums);
}

function isValidDate(y, m, d) {
  if (!y || !m || !d) return false;
  const year = parseInt(y), month = parseInt(m), day = parseInt(d);
  if (isNaN(year) || isNaN(month) || isNaN(day)) return false;
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

// ── DOM 헬퍼 ──
function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function showToast(msg, type = 'info', duration = 3500) { const t = document.getElementById('toast'); if (!t) return; t.textContent = msg; t.className = `toast toast-${type} show`; clearTimeout(t._timer); t._timer = setTimeout(() => t.classList.remove('show'), duration); }
function showLoading(v) { const el = document.getElementById('loading-overlay'); if (el) el.style.display = v ? 'flex' : 'none'; }

function getFriendlyError(e, fallback) {
  const code = e?.code || '';
  if (code === 'permission-denied')      return '접근 권한이 없습니다. 관리자에게 문의하세요.';
  if (code === 'unavailable')            return '서버에 연결할 수 없습니다. 인터넷 연결을 확인해주세요.';
  if (code === 'network-request-failed') return '인터넷 연결을 확인하고 다시 시도해주세요.';
  if (code === 'not-found')              return '요청한 데이터를 찾을 수 없습니다.';
  if (code === 'deadline-exceeded')      return '요청 시간이 초과되었습니다. 잠시 후 다시 시도해주세요.';
  if (code === 'resource-exhausted')     return '서버 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.';
  if (code === 'unauthenticated')        return '로그인이 필요합니다. 다시 로그인해주세요.';
  return (fallback || '오류가 발생했습니다.') + (e?.message ? ' (' + e.message + ')' : '');
}

function togglePw(inputId, btn) { const input = document.getElementById(inputId); if (!input) return; const isText = input.type === 'text'; input.type = isText ? 'password' : 'text'; const icon = btn.querySelector('i'); if (icon) { icon.className = isText ? 'fas fa-eye' : 'fas fa-eye-slash'; } }
window.togglePw = togglePw;

function attachCapsLockWarn(inputId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const wrap = input.closest('.pw-wrap');
  if (!wrap) return;
  const warnId = inputId + '-caps';
  let warn = document.getElementById(warnId);
  if (!warn) {
    warn = document.createElement('div');
    warn.id = warnId;
    warn.className = 'caps-warn';
    warn.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Caps Lock이 켜져 있습니다';
    wrap.insertAdjacentElement('afterend', warn);
  }
  const handler = e => {
    warn.classList.toggle('show', !!(e.getModifierState && e.getModifierState('CapsLock')));
  };
  if (input._capsHandler) {
    input.removeEventListener('keyup', input._capsHandler);
    input.removeEventListener('keydown', input._capsHandler);
  }
  input._capsHandler = handler;
  input.addEventListener('keyup', handler);
  input.addEventListener('keydown', handler);
}

function attachAllCapsLockWarns() {
  document.querySelectorAll('input[type="password"]').forEach(el => {
    if (el.id) attachCapsLockWarn(el.id);
  });
}

// ── 카드 배너 / 페이지네이션 빌더 ──

// 긴급/완료지연 배너 HTML (job-card 상단 강조 바)
// vMargin: 카드 상/하 패딩 역수 (e.g. '-18px'), hMargin: 좌/우 패딩 역수 (e.g. '-20px')
function buildJobCardBanner(isUrgent, overdueDays, vMargin, hMargin) {
  vMargin = vMargin || '-12px';
  hMargin = hMargin || '-16px';
  const hPad = hMargin.replace('-', '');
  const baseStyle = `font-size:11px;font-weight:700;border-radius:var(--radius) var(--radius) 0 0`;
  const margin = `margin:${vMargin} ${hMargin} 4px;padding:4px ${hPad};`;
  if (isUrgent) {
    return `<div style="background:${COLORS.URGENT_BG};${margin}color:${COLORS.URGENT_TEXT};border-bottom:1px solid ${COLORS.URGENT_BORDER};${baseStyle}"><i class="fas fa-bolt"></i> 긴급</div>`;
  }
  if (overdueDays >= 3) {
    return `<div style="background:${COLORS.OVERDUE_BG};${margin}color:${COLORS.OVERDUE_TEXT};border-bottom:1px solid ${COLORS.OVERDUE_BORDER};${baseStyle}"><i class="fas fa-clock"></i> 시공일 ${overdueDays}일 경과 · 완료 처리 필요</div>`;
  }
  return '';
}

// 페이지네이션 HTML
// opts: { page, totalPages, count, goPageFn, useSkip10?, inputId?, inputFn? }
function buildPaginationHtml(opts) {
  const { page, totalPages, count, goPageFn, useSkip10, inputId, inputFn } = opts;
  if (totalPages <= 1) return '';
  const blockStart = Math.floor((page - 1) / 10) * 10 + 1;
  const blockEnd   = Math.min(blockStart + 9, totalPages);
  const pageNums   = [];
  for (let p = blockStart; p <= blockEnd; p++) {
    pageNums.push(`<button onclick="${goPageFn}(${p})" style="min-width:32px;height:32px;padding:0 6px;border:1px solid ${p===page?'var(--primary)':'var(--border)'};background:${p===page?'var(--primary)':'#fff'};color:${p===page?'#fff':'var(--text)'};border-radius:6px;font-size:13px;font-weight:${p===page?'700':'400'};cursor:pointer">${p}</button>`);
  }
  const btnStyle = 'min-width:32px;height:32px;padding:0 6px;border:1px solid var(--border);background:#fff;color:var(--text);border-radius:6px;font-size:12px;cursor:pointer;font-weight:600';
  const firstBtn = useSkip10
    ? `<button onclick="${goPageFn}(Math.max(1,${page}-10))" style="${btnStyle}" title="10페이지 이전">«</button>`
    : `<button onclick="${goPageFn}(1)" style="${btnStyle}" title="맨 앞">«</button>`;
  const lastBtn = useSkip10
    ? `<button onclick="${goPageFn}(Math.min(${totalPages},${page}+10))" style="${btnStyle}" title="10페이지 다음">»</button>`
    : `<button onclick="${goPageFn}(${totalPages})" style="${btnStyle}" title="맨 뒤">»</button>`;
  const inputHtml = (inputId && inputFn) ? `
        <input type="number" id="${inputId}" min="1" max="${totalPages}" placeholder="페이지" style="width:60px;height:32px;padding:0 8px;border:1px solid var(--border);border-radius:6px;font-size:13px;text-align:center;margin-left:6px" onkeydown="if(event.key==='Enter')${inputFn}(${totalPages})" />
        <button onclick="${inputFn}(${totalPages})" style="${btnStyle};background:var(--primary);color:#fff;border-color:var(--primary);padding:0 10px">이동</button>` : '';
  return `
      <div style="display:flex;align-items:center;justify-content:center;gap:4px;margin-top:16px;flex-wrap:wrap">
        ${firstBtn}
        <button onclick="${goPageFn}(Math.max(1,${page}-1))" style="${btnStyle}" title="이전">‹</button>
        ${pageNums.join('')}
        <button onclick="${goPageFn}(Math.min(${totalPages},${page}+1))" style="${btnStyle}" title="다음">›</button>
        ${lastBtn}
        <span style="font-size:12px;color:var(--text-muted);margin-left:${useSkip10?'6px':'4px'}">${page} / ${totalPages}페이지 · 총 ${count}건</span>${inputHtml}
      </div>`;
}

// ── 시공 상태 상수 ──
const STATUS = {
  OPEN: 'OPEN',
  PENDING: 'PENDING',
  ASSIGNED: 'ASSIGNED',
  PENDING_CONFIRM: 'PENDING_CONFIRM',
  DONE: 'DONE',
  CANCELLED: 'CANCELLED',
  REJECTED: 'REJECTED',
  CANCEL_REQ_COMPANY: 'CANCEL_REQUESTED_BY_COMPANY',
  CANCEL_REQ_INSTALLER: 'CANCEL_REQUESTED_BY_INSTALLER',
};

// 취소요청 상태 여부 (업체/기사 양쪽 모두)
function isCancelRequested(status) {
  return status === STATUS.CANCEL_REQ_COMPANY || status === STATUS.CANCEL_REQ_INSTALLER;
}
