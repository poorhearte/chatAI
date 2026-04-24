const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onRequest }  = require('firebase-functions/v2/https');
const { initializeApp }  = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getMessaging }   = require('firebase-admin/messaging');
const { getAuth }        = require('firebase-admin/auth');

initializeApp();

/**
 * 매일 자정(한국 시간) 실행
 * - appSettings/global 에서 autoCleanupEnabled / autoCleanupMonths 읽기
 * - status=DONE & settlementStatus=confirmed & createdAt이 기준 이전인 시공건 자동 삭제
 */
exports.autoCleanupJobs = onSchedule(
  {
    schedule: '0 0 * * *',   // 매일 00:00
    timeZone: 'Asia/Seoul',
    region: 'asia-northeast3' // 서울 리전
  },
  async () => {
    const db = getFirestore();

    // 1. 설정 확인
    const settingsSnap = await db.doc('appSettings/global').get();
    const settings = settingsSnap.exists ? settingsSnap.data() : {};

    if (!settings.autoCleanupEnabled) {
      console.log('자동 삭제 비활성화 — 종료');
      return;
    }

    const months = settings.autoCleanupMonths || 12;
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - months);

    console.log(`자동 삭제 실행: ${months}개월 이전(${cutoff.toISOString()}) 정산완료 시공건`);

    // 2. 대상 시공건 조회 (DONE + confirmed)
    const snap = await db.collection('jobs')
      .where('status', '==', 'DONE')
      .where('settlementStatus', '==', 'confirmed')
      .get();

    if (snap.empty) {
      console.log('삭제 대상 없음');
      return;
    }

    // 3. cutoff 이전 문서만 필터링 후 배치 삭제
    const batch = db.batch();
    let count = 0;

    snap.docs.forEach(docSnap => {
      const data = docSnap.data();
      const createdAt = data.createdAt?.toDate?.() ?? null;
      if (createdAt && createdAt <= cutoff) {
        batch.delete(docSnap.ref);
        count++;
      }
    });

    if (count === 0) {
      console.log('기준일 이전 문서 없음');
      return;
    }

    await batch.commit();
    console.log(`✅ 자동 삭제 완료: ${count}건`);
  }
);

/**
 * FCM 푸시 알림 전송 HTTP 함수
 * POST { targetUid, title, body, jobId? }
 * - users/{targetUid}.fcmTokens 배열의 모든 기기로 전송
 * - 만료된 토큰은 자동 제거
 */
exports.sendPushNotif = onRequest(
  {
    region: 'asia-northeast3',
    cors: true,
  },
  async (req, res) => {
    if (req.method !== 'POST') { res.status(405).send('Method Not Allowed'); return; }

    // Firebase ID 토큰 인증 검증
    const authHeader = req.headers.authorization || '';
    const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!idToken) { res.status(401).send('Unauthorized'); return; }
    try {
      await getAuth().verifyIdToken(idToken);
    } catch (e) {
      res.status(401).send('Invalid token'); return;
    }

    const { targetUid, title, body, jobId } = req.body || {};
    if (!targetUid || !body) { res.status(400).send('targetUid, body required'); return; }

    const db = getFirestore();
    const userSnap = await db.doc(`users/${targetUid}`).get();
    if (!userSnap.exists) { res.status(404).send('user not found'); return; }

    const tokens = userSnap.data().fcmTokens || [];
    if (!tokens.length) { res.status(200).json({ sent: 0, reason: 'no tokens' }); return; }

    const messaging = getMessaging();
    const message = {
      data: {
        title: String(title || '툭탁').slice(0, 100),
        body:  String(body  || '').slice(0, 300),
        jobId: String(jobId || '').slice(0, 64),
      },
      tokens,
      webpush: {
        headers: { Urgency: 'high' },
      },
    };

    let result;
    try {
      result = await messaging.sendEachForMulticast(message);
    } catch (err) {
      console.error('FCM 전송 실패:', err);
      res.status(500).json({ error: 'FCM 전송 중 오류 발생' });
      return;
    }
    console.log(`FCM 전송: ${result.successCount}성공 / ${result.failureCount}실패 (uid=${targetUid})`);

    // 만료/invalid 토큰 제거
    const expiredTokens = [];
    result.responses.forEach((r, i) => {
      if (!r.success) {
        const code = r.error?.code;
        if (code === 'messaging/invalid-registration-token' ||
            code === 'messaging/registration-token-not-registered') {
          expiredTokens.push(tokens[i]);
        }
      }
    });
    if (expiredTokens.length) {
      await db.doc(`users/${targetUid}`).update({
        fcmTokens: FieldValue.arrayRemove(...expiredTokens),
      });
      console.log(`만료 토큰 ${expiredTokens.length}개 제거`);
    }

    res.status(200).json({ sent: result.successCount, failed: result.failureCount });
  }
);
