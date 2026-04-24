---
name: tooktak project overview
description: tooktak 시공관리 플랫폼 - 단일 HTML SPA, Firebase 백엔드, 주요 아키텍처 및 반복 패턴
type: project
---

단일 index.html 파일(497KB)에 HTML/CSS/JS 전체가 포함된 SPA 구조.

**Why:** 배포 단순화를 위해 단일 파일 구조 채택. Firebase (Auth + Firestore + Storage) 백엔드.

**How to apply:** 파일 분리 리팩토링 제안 시 이 구조를 고려해야 함. 코드 리뷰 시 단일 파일의 유지보수성 문제 우선 지적.

- 역할: admin, company(업체), installer(시공기사)
- 라우팅: hash 기반 SPA (navigate/render 함수)
- CSS: CSS custom properties 사용, 다크모드 [data-theme="dark"] 지원
- 이미지: Firebase Storage 대신 base64 인코딩으로 Firestore에 직접 저장 (성능 문제 있음)
- 채팅: Firestore onSnapshot 실시간 구독 (_chatUnsub, _chatJobUnsub, _applicantChatUnsub, _applicantChatInstallerUnsub)
- PWA: service worker + manifest 지원

**확인된 CSS 버그:**
- 665번 줄: var(--card) 미정의 변수 사용 (.search-history-dropdown background) → var(--bg-card)로 교체
- 3901~3921번 줄: var(--text-primary) 미정의 변수 사용 (관리자 검색 영역 inline style 다수)
- 836번 줄: .form-input이 @media (max-width:600px) 블록 안에 잘못 중첩 (전역 클래스가 모바일 전용이 됨) → 블록 바깥으로 이동
- 299~301번 줄: .form-grid .addr-group과 .form-grid .form-actions가 콤마로 묶여 addr-group에 flex-end 정렬 의도치 않게 적용
- 인쇄 스타일(@media print) 중복 규칙: 877~883번 줄에 body > *:not() 선언이 두 번
- 507번 줄: .mobile-right-group { display:flex } 가 515번 줄에서 완전한 재선언으로 중복 (같은 미디어 쿼리 내)
- 338번 줄: .job-card-list.compact의 gap이 기본 .job-card-list gap(12px)과 동일 — compact 수식자가 실질 효과 없음
- var(--info)는 JS 인라인 스타일에서 사용되지만 :root에 정의 있음(111번 줄). var(--blue), var(--error)도 :root 131~132번 줄에 정의됨 — 미정의 아님

**확인된 JS 버그:**
- 1311번 줄: _chatBadgeIntervalId setInterval이 로그아웃 시에만 clearInterval됨 — 인증 오류로 navigate('login') 시 누수
- 4501번 줄: _draftTimer setInterval이 MutationObserver 또는 성공 시 해제되지만 오류 경로에서 clearInterval 누락
- 채팅 onSnapshot(_chatJobUnsub)이 navigate()에서 해제되지 않음 (1629~1631번에 _chatUnsub, _applicantChatUnsub만 해제)
- 전역 window._ 네임스페이스 오염 다수 (_adminJobs, _companyJobs, _cancelLogs, _cleanupTargets 등)

**HTML 구조 문제:**
- 전체 앱이 JS 동적 렌더링. body 직속 요소가 모두 div. <main id="app"> 권장
- SPA 뷰 전환 시 document.title 미업데이트 — 스크린 리더/히스토리 문제
- #loading-overlay에 role="status" aria-live="polite" 미적용

**성능 문제:**
- 이미지를 base64로 Firestore에 저장: 단일 시공건에 수MB 이상 저장 가능, 읽기 비용 폭증
- 3306번 줄: getAllJobs() 전체 조회 후 클라이언트 필터링 (인덱스 미활용)
- 관리자 대시보드에서 FS.getUsers() + FS.getAllJobs() 동시 전체 조회
