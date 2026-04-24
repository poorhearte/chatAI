// tooktak - Firebase 초기화 및 데이터 접근 레이어
// Supabase 이사 시 이 파일만 교체하면 됩니다.

// ── Firebase 임포트 ──
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.8.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, signOut, onAuthStateChanged, setPersistence, browserLocalPersistence, browserSessionPersistence, verifyBeforeUpdateEmail, EmailAuthProvider, reauthenticateWithCredential, deleteUser, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/11.8.1/firebase-auth.js';
import { initializeFirestore, getFirestore, persistentLocalCache, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, query, where, orderBy, getDocs, onSnapshot, limit, serverTimestamp, Timestamp, arrayUnion, arrayRemove } from 'https://www.gstatic.com/firebasejs/11.8.1/firebase-firestore.js';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'https://www.gstatic.com/firebasejs/11.8.1/firebase-storage.js';
import { getMessaging, getToken, onMessage } from 'https://www.gstatic.com/firebasejs/11.8.1/firebase-messaging.js';

// ── Firebase 설정 ──
const firebaseConfig = {
  apiKey: "AIzaSyAJtNHLte_ftPvd8nE5JBhzQHz4LKkj4uE",
  authDomain: "tooktakproject.firebaseapp.com",
  projectId: "tooktakproject",
  storageBucket: "tooktakproject.firebasestorage.app",
  messagingSenderId: "820078810792",
  appId: "1:820078810792:web:4e72b76fb66c0e4175d49d",
  measurementId: "G-QK4WMQ6W3K"
};

// ── Firebase 초기화 ──
const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);

// 오프라인 캐시 활성화: 재방문 시 IndexedDB에서 즉시 로드, 네트워크 응답으로 갱신
let db;
try {
  db = initializeFirestore(firebaseApp, {
    localCache: persistentLocalCache()
  });
} catch (e) {
  // 시크릿 모드·IndexedDB 비활성 환경 → 메모리 캐시로 폴백
  db = getFirestore(firebaseApp);
}
export { db };
export const storage = getStorage(firebaseApp);
export const messaging = getMessaging(firebaseApp);

// ── FCM VAPID 공개 키 ──
export const FCM_VAPID_KEY = 'BIOV18bdIHJ5GpsBh6XXUmn0ZLeyGxZy6QZBywLtnBOJTLKCYBQdFwlmImDS3DkzMqUE4D-ORibp7FDN3sBVRnE';

// ── Firebase 함수 재-export (index.html에서 직접 사용) ──
export { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, updatePassword, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence, verifyBeforeUpdateEmail, EmailAuthProvider, reauthenticateWithCredential, deleteUser, sendPasswordResetEmail };
export { doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, collection, query, where, orderBy, getDocs, onSnapshot, limit, serverTimestamp, Timestamp, arrayUnion, arrayRemove };
export { ref, uploadBytes, getDownloadURL };
export { getToken, onMessage };

// ── 인증 서비스 ──
export const AuthService = {
  /**
   * 이메일/비밀번호로 로그인
   * @param {string} email - 사용자 이메일
   * @param {string} password - 사용자 비밀번호
   * @returns {Promise<Object>} Firebase User 객체
   */
  async login(email, password) { const cred = await signInWithEmailAndPassword(auth, email, password); return cred.user; },
  /**
   * 이메일/비밀번호로 신규 계정 생성
   * @param {string} email - 사용자 이메일
   * @param {string} password - 사용자 비밀번호
   * @returns {Promise<Object>} 생성된 Firebase User 객체
   */
  async register(email, password) { const cred = await createUserWithEmailAndPassword(auth, email, password); return cred.user; },
  /**
   * 현재 로그인된 사용자를 로그아웃
   * @returns {Promise<void>}
   */
  async logout() {
    try { sessionStorage.removeItem('tt_nav'); } catch(_) {}
    // 로그아웃 시 현재 기기 FCM 토큰 제거 (다른 계정 로그인 시 토큰 오염 방지)
    try {
      const token = localStorage.getItem('tt_fcm_token');
      if (token && auth.currentUser) {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), { fcmTokens: arrayRemove(token) });
      }
      localStorage.removeItem('tt_fcm_token');
    } catch(_) {}
    await signOut(auth);
  },
  /**
   * 인증 상태 변경 구독 (로그인/로그아웃 이벤트 감지)
   * @param {function(Object|null): void} cb - 상태 변경 시 호출될 콜백
   * @returns {function} 구독 해제 함수 (unsubscribe)
   */
  onStateChanged(cb) { return onAuthStateChanged(auth, cb); }
};

// ── Firestore 데이터 접근 레이어 ──
export const FS = {
  /**
   * UID로 사용자 단건 조회
   * @param {string} uid - Firebase Auth UID
   * @returns {Promise<Object|null>} 사용자 객체 (없으면 null)
   */
  async getUser(uid) {
    const cached = FS._userCache?.[uid];
    if (cached && (Date.now() - cached._ts) < 60000) return cached;
    const snap = await getDoc(doc(db, 'users', uid));
    const result = snap.exists() ? { id: snap.id, ...snap.data() } : null;
    if (result) { if (!FS._userCache) FS._userCache = {}; FS._userCache[uid] = { ...result, _ts: Date.now() }; }
    return result;
  },
  /**
   * 사용자 문서 생성 또는 병합 저장
   * @param {string} uid - Firebase Auth UID
   * @param {Object} data - 저장할 사용자 데이터
   * @returns {Promise<void>}
   */
  async setUser(uid, data) { await setDoc(doc(db, 'users', uid), data, { merge: true }); },
  /**
   * 전체 사용자 목록 조회 (역할 필터 옵션)
   * @param {string} [roleFilter] - 필터링할 역할. 생략 시 전체 반환
   * @returns {Promise<Object[]>} 사용자 객체 배열
   */
  async getUsers(roleFilter) { let q = collection(db, 'users'); if (roleFilter) q = query(collection(db, 'users'), where('role', '==', roleFilter)); const snap = await getDocs(q); return snap.docs.map(d => ({ id: d.id, ...d.data() })); },
  /**
   * 사용자 문서 부분 업데이트
   * @param {string} uid - Firebase Auth UID
   * @param {Object} patch - 업데이트할 필드 객체
   * @returns {Promise<void>}
   */
  async updateUser(uid, patch) { await updateDoc(doc(db, 'users', uid), patch); if (FS._userCache) delete FS._userCache[uid]; },
  /**
   * 시공건 신규 생성 (초기 status: 'OPEN')
   * @param {Object} data - 시공건 데이터
   * @returns {Promise<string>} 생성된 시공건 문서 ID
   */
  async createJob(data) { const ref2 = await addDoc(collection(db, 'jobs'), { ...data, status: 'OPEN', createdAt: serverTimestamp() }); return ref2.id; },
  /**
   * 시공건 단건 조회
   * @param {string} id - 시공건 문서 ID
   * @returns {Promise<Object|null>} 시공건 객체 (없으면 null)
   */
  async getJob(id) {
    const cached = FS._jobCache?.[id];
    if (cached && (Date.now() - cached._ts) < 30000) return cached;
    const snap = await getDoc(doc(db, 'jobs', id));
    const result = snap.exists() ? { id: snap.id, ...snap.data() } : null;
    if (result) { if (!FS._jobCache) FS._jobCache = {}; FS._jobCache[id] = { ...result, _ts: Date.now() }; }
    return result;
  },
  /**
   * 시공건 부분 업데이트 (updatedAt 자동 기록)
   * @param {string} id - 시공건 문서 ID
   * @param {Object} patch - 업데이트할 필드 객체
   * @returns {Promise<void>}
   */
  async updateJob(id, patch) { await updateDoc(doc(db, 'jobs', id), { ...patch, updatedAt: serverTimestamp() }); if (FS._jobCache) delete FS._jobCache[id]; },
  /**
   * 시공건 문서 삭제
   * @param {string} id - 시공건 문서 ID
   * @returns {Promise<void>}
   */
  async deleteJob(id) { await deleteDoc(doc(db, 'jobs', id)); if (FS._jobCache) delete FS._jobCache[id]; },

  // ── 회원탈퇴 관련 ──
  /**
   * 사용자의 진행 중 시공건 조회 (OPEN/PENDING/ASSIGNED/취소요청 상태)
   * @param {string} uid - Firebase Auth UID
   * @param {'company'|'installer'} role - 사용자 역할
   * @returns {Promise<Object[]>} 진행 중 시공건 배열
   */
  async getActiveJobsByUser(uid, role) {
    const field = role === 'installer' ? 'assignedInstallerId' : 'companyId';
    const ACTIVE = ['OPEN','PENDING','ASSIGNED','CANCEL_REQUESTED_BY_COMPANY','CANCEL_REQUESTED_BY_INSTALLER'];
    const snap = await getDocs(query(collection(db, 'jobs'), where(field, '==', uid)));
    return snap.docs.map(d=>({id:d.id,...d.data()})).filter(j=>ACTIVE.includes(j.status));
  },
  /**
   * 완료된 시공건 익명화 처리 (DONE 상태 기록 유지, 개인정보 필드 제거)
   * @param {string} uid - 탈퇴할 사용자의 Firebase Auth UID
   * @param {'company'|'installer'} role - 사용자 역할
   * @returns {Promise<void>} 1건이라도 실패 시 Error throw
   */
  async anonymizeUserJobs(uid, role) {
    const field = role === 'installer' ? 'assignedInstallerId' : 'companyId';
    const snap = await getDocs(query(collection(db, 'jobs'), where(field, '==', uid)));
    const ANON_LABEL = '탈퇴한 사용자';
    const batch = snap.docs.map(async d => {
      const data = d.data();
      if (data.status !== 'DONE') return;
      const patch = {};
      if (role === 'company') {
        patch.companyName = ANON_LABEL;
        patch.companyId   = 'deleted';
        patch.customerName = null;
        patch.customerPhone = null;
        patch.customerAddressFull = null;
        patch.shippingOrigin = null;
      } else {
        patch.assignedInstallerName  = ANON_LABEL;
        patch.assignedInstallerId    = 'deleted';
        patch.assignedInstallerPhone = null;
      }
      await updateDoc(doc(db, 'jobs', d.id), patch);
    });
    const results = await Promise.allSettled(batch);
    const failures = results.filter(r => r.status === 'rejected');
    if (failures.length > 0) {
      throw new Error(`시공 기록 ${failures.length}건 처리 중 오류가 발생했습니다. 잠시 후 다시 시도해주세요.`);
    }
  },
  /**
   * Firestore users 컬렉션에서 사용자 문서 삭제 (회원탈퇴 마지막 단계)
   * @param {string} uid - Firebase Auth UID
   * @returns {Promise<void>}
   */
  async deleteUserDoc(uid) { await deleteDoc(doc(db, 'users', uid)); },
  /**
   * 특정 업체의 시공건 목록 조회 (시공일 오름차순 정렬)
   * @param {string} companyId - 업체 사용자 UID
   * @returns {Promise<Object[]>} 시공건 배열
   */
  async getJobsByCompany(companyId) { const q = query(collection(db, 'jobs'), where('companyId', '==', companyId)); const snap = await getDocs(q); const docs = snap.docs.map(d => ({ id: d.id, ...d.data() })); return docs.sort((a, b) => (a.installDate||'9999-99-99').localeCompare(b.installDate||'9999-99-99')); },
  /**
   * OPEN 및 PENDING 상태의 시공건 조회 (시공기사 구인 중인 시공건)
   * @returns {Promise<Object[]>} 시공건 배열 (시공일 오름차순 정렬)
   */
  async getOpenJobs() {
    const [snapOpen, snapPending] = await Promise.all([
      getDocs(query(collection(db, 'jobs'), where('status', '==', 'OPEN'))),
      getDocs(query(collection(db, 'jobs'), where('status', '==', 'PENDING')))
    ]);
    const docs = [
      ...snapOpen.docs.map(d => ({ id: d.id, ...d.data() })),
      ...snapPending.docs.map(d => ({ id: d.id, ...d.data() }))
    ];
    return docs.sort((a, b) => (a.installDate||'9999-99-99').localeCompare(b.installDate||'9999-99-99'));
  },
  /**
   * 전체 시공건 목록 조회 (관리자 전용, 시공일 오름차순 정렬)
   * @returns {Promise<Object[]>} 전체 시공건 배열
   */
  async getAllJobs() { const snap = await getDocs(collection(db, 'jobs')); const docs = snap.docs.map(d => ({ id: d.id, ...d.data() })); return docs.sort((a, b) => (a.installDate||'9999-99-99').localeCompare(b.installDate||'9999-99-99')); },
  /**
   * 특정 시공기사와 관련된 시공건 목록 조회
   * @param {string} installerId - 시공기사 사용자 UID
   * @returns {Promise<Object[]>} 시공건 배열 (시공일 오름차순 정렬)
   */
  async getJobsByInstaller(installerId) {
    const [snapA, snapP, snapApplied] = await Promise.all([
      getDocs(query(collection(db, 'jobs'), where('assignedInstallerId', '==', installerId))),
      getDocs(query(collection(db, 'jobs'), where('pendingInstallerId', '==', installerId))),
      getDocs(query(collection(db, 'jobs'), where('applicantIds', 'array-contains', installerId)))
    ]);
    const map = {};
    [...snapA.docs, ...snapP.docs, ...snapApplied.docs].forEach(d => { map[d.id] = { id: d.id, ...d.data() }; });
    return Object.values(map).sort((a, b) => (a.installDate||'9999-99-99').localeCompare(b.installDate||'9999-99-99'));
  },
  /**
   * Firebase Storage에 단일 파일 업로드
   * @param {File} file - 업로드할 파일 객체
   * @param {string} path - Storage 저장 경로
   * @returns {Promise<string>} 업로드된 파일의 다운로드 URL
   */
  async uploadFile(file, path) { const storageRef = ref(storage, `${path}/${Date.now()}_${file.name}`); await uploadBytes(storageRef, file); return await getDownloadURL(storageRef); },
  /**
   * Firebase Storage에 복수 파일 순차 업로드
   * @param {File[]} files - 업로드할 파일 객체 배열
   * @param {string} path - Storage 저장 경로
   * @returns {Promise<string[]>} 업로드된 파일들의 다운로드 URL 배열
   */
  async uploadFiles(files, path) { const urls = []; for (const f of files) urls.push(await this.uploadFile(f, path)); return urls; },
  /**
   * 관리자 계정 존재 여부 확인 (최초 설정 화면 분기용)
   * @returns {Promise<boolean>} 관리자 계정이 하나 이상 존재하면 true
   */
  async hasAdminAccount() {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'admin')));
    return !snap.empty;
  },
  // ── 알림 ──
  /**
   * 알림 문서 생성 (isRead: false, createdAt 자동 기록)
   * @param {Object} data - 알림 데이터
   * @returns {Promise<void>}
   */
  async addNotification(data) {
    await addDoc(collection(db, 'notifications'), {
      ...data,
      isRead: false,
      createdAt: serverTimestamp()
    });
  },
  /**
   * 특정 사용자의 알림 목록 조회 (최신순 정렬)
   * @param {string} uid - 알림 수신자 Firebase Auth UID
   * @returns {Promise<Object[]>} 알림 객체 배열
   */
  async getNotifications(uid) {
    const q = query(collection(db, 'notifications'), where('targetUid', '==', uid));
    const snap = await getDocs(q);
    return snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
  },
  /**
   * 알림 단건 읽음 처리
   * @param {string} id - 알림 문서 ID
   * @returns {Promise<void>}
   */
  async markNotifRead(id) { await updateDoc(doc(db,'notifications',id),{isRead:true}); },
  /**
   * 특정 사용자의 미읽음 알림 전체 읽음 처리
   * @param {string} uid - 알림 수신자 Firebase Auth UID
   * @returns {Promise<void>}
   */
  async markAllNotifsRead(uid) {
    const q = query(collection(db,'notifications'),where('targetUid','==',uid),where('isRead','==',false));
    const snap = await getDocs(q);
    await Promise.all(snap.docs.map(d=>updateDoc(d.ref,{isRead:true})));
  },
  // ── 변경 이력 ──
  /**
   * 시공건 변경 이력 항목 추가
   * @param {string} jobId - 시공건 문서 ID
   * @param {Object} entry - 이력 데이터
   * @returns {Promise<void>}
   */
  async addHistory(jobId, entry) {
    await addDoc(collection(db, 'jobHistories'), {
      jobId,
      ...entry,
      createdAt: serverTimestamp()
    });
  },
  /**
   * 시공건의 변경 이력 목록 조회 (오래된 순 정렬)
   * @param {string} jobId - 시공건 문서 ID
   * @returns {Promise<Object[]>} 변경 이력 배열
   */
  async getHistories(jobId) {
    const q = query(collection(db,'jobHistories'), where('jobId','==',jobId));
    const snap = await getDocs(q);
    return snap.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(a.createdAt?.seconds||0)-(b.createdAt?.seconds||0));
  },

  serverTimestamp, Timestamp,

  // ── 로그인 이력 ──
  /**
   * 로그인 이력 기록 (디바이스 종류 자동 감지)
   * @param {string} uid - Firebase Auth UID
   * @param {string} email - 로그인한 이메일
   * @param {string} role - 사용자 역할
   * @returns {Promise<void>}
   */
  async saveLoginLog(uid, email, role) {
    const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
    await addDoc(collection(db, 'loginLogs'), {
      uid,
      email: email || '',
      role:  role  || '',
      device: isMobile ? 'mobile' : 'pc',
      createdAt: serverTimestamp()
    });
  },
  /**
   * 로그인 이력 목록 조회 (최신순, 기본 50건)
   * @param {number} [limitCount=50] - 조회할 최대 건수
   * @returns {Promise<Object[]>} 로그인 이력 배열
   */
  async getLoginLogs(limitCount = 50) {
    const q = query(
      collection(db, 'loginLogs'),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  },
  /**
   * 앱 전역 설정 조회 (appSettings/global 문서)
   * @returns {Promise<Object>} 설정 객체 (문서 없으면 빈 객체 반환)
   */
  async getAppSettings() {
    const ref = doc(db, 'appSettings', 'global');
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : {};
  },
  /**
   * 앱 전역 설정 저장 (appSettings/global 문서, 병합 저장)
   * @param {Object} data - 저장할 설정 객체
   * @returns {Promise<void>}
   */
  async saveAppSettings(data) {
    const ref = doc(db, 'appSettings', 'global');
    await setDoc(ref, data, { merge: true });
  }
};
