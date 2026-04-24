# CODEMAP — 툭탁 index.html 함수 지도
> 라인번호 없음 — 함수명으로 grep해서 항상 정확한 위치 찾기
> 사용법: 아래에서 함수명 확인 → grep -n "함수명" index.html → 해당 줄만 Read

---

## 🔥 Firebase / 서비스

| 함수/객체 | 설명 |
|-----------|------|
| `firebaseConfig` | Firebase 프로젝트 설정 (절대 변경 금지) |
| `AuthService` | 로그인/로그아웃/회원가입 래퍼 |
| `FS` | 전체 Firestore 쿼리 객체 |
| `FS.getJobs` | 시공건 목록 조회 |
| `FS.getJob` | 시공건 단건 조회 |
| `FS.addJob` | 시공건 등록 |
| `FS.updateJob` | 시공건 수정 |
| `FS.deleteJob` | 시공건 삭제 |
| `FS.getOpenJobs` | 배정가능 시공건 조회 |
| `FS.getUser` | 사용자 조회 |
| `FS.updateUser` | 사용자 수정 |
| `FS.deleteUserDoc` | 사용자 문서 삭제 |
| `FS.addNotif` | 알림 추가 |
| `FS.getNotifs` | 알림 조회 |
| `FS.addHistory` | 변경이력 추가 |
| `FS.getHistory` | 변경이력 조회 |
| `FS.saveAppSettings` | 앱 설정 저장 |
| `FS.getAppSettings` | 앱 설정 조회 |

---

## 🌐 전역 상태 + 유틸

| 함수/변수 | 설명 |
|-----------|------|
| `currentUser` | 현재 로그인 Firebase User |
| `currentUserData` | Firestore users 문서 |
| `hasRole` | 역할 권한 검사 |
| `getRoleMismatchMsg` | 역할 불일치 메시지 |
| `formatDate` | 날짜 포맷 (YYYY-MM-DD) |
| `formatMoney` | 금액 포맷 (원) |
| `getOverdueDays` | 시공 지연 일수 계산 |
| `makeOverdueBanner` | 지연 배너 HTML |
| `formatPhoneNumber` | 전화번호 자동 하이픈 |
| `getNotifStyle` | 알림 타입별 스타일 |
| `pushNotif` | 알림 발송 |
| `toggleNotifSetting` | 알림 설정 토글 |
| `pushHistory` | 변경이력 기록 |
| `refreshChatBadge` | 채팅 안읽음 배지 갱신 |
| `markChatRead` | 채팅 읽음 처리 |
| `refreshNotifBadge` | 알림 배지 갱신 |
| `getSettleInfo` | 정산 상태 정보 |
| `getSettleBadge` | 정산 배지 HTML |
| `getStatusLabel` | 시공건 상태 한글 |
| `getStatusClass` | 시공건 상태 CSS 클래스 |
| `getRoleLabel` | 역할 한글 |
| `getRoleBadgeClass` | 역할 배지 CSS |
| `esc` | XSS 방지 이스케이프 |
| `showToast` | 토스트 메시지 |
| `showLoading` | 로딩 오버레이 |
| `getFriendlyError` | 에러 메시지 번역 |
| `togglePw` | 비밀번호 표시 토글 |
| `attachCapsLockWarn` | 캡스락 경고 |
| `attachAllCapsLockWarns` | 전체 캡스락 경고 등록 |

---

## 💬 채팅

| 함수 | 설명 |
|------|------|
| `initChat` | 채팅 초기화 (실시간 리스너) |
| `sendChatMsg` | 채팅 메시지 전송 |
| `compressImage` | 이미지 압축 |
| `sendChatImg` | 채팅 이미지 전송 |
| `cancelChatImg` | 채팅 이미지 취소 |
| `renderChatSection` | 채팅 UI 렌더링 |
| `toggleDarkMode` | 다크모드 토글 |

---

## 🔀 라우터 + 부트스트랩

| 함수 | 설명 |
|------|------|
| `goBack` | 뒤로가기 |
| `backBtn` | 뒤로가기 버튼 HTML |
| `navigate` | 화면 이동 |
| `render` | 뷰 렌더링 라우터 (case 분기) |
| `homeView` | 역할별 홈화면 반환 |
| `openNotifPanel` | 알림 패널 열기 |
| `handleNotifClick` | 알림 클릭 처리 |
| `markAllRead` | 알림 전체 읽음 |
| `autoCleanupConfirmedJobs` | 정산완료 30일+ 자동삭제 |
| `showOverdueBanner` | 지연 배너 표시 |
| `autoAlertOverdueJobs` | 지연건 자동 알림 |

---

## 🧭 네비게이션 바

| 함수 | 설명 |
|------|------|
| `renderNav` | 역할별 네비바 렌더링 |

---

## 👤 프로필 / 내정보 / 탈퇴

| 함수 | 설명 |
|------|------|
| `renderMyInfo` | 내 정보 조회 화면 |
| `renderProfile` | 프로필 수정 화면 |
| `requestWithdrawal` | 회원탈퇴 요청 |
| `_withdrawalStep2` | 탈퇴 2단계 처리 |
| `toggleProfileMenu` | 프로필 메뉴 토글 |
| `togglePcProfileMenu` | PC 프로필 메뉴 |
| `closePcProfileMenu` | PC 프로필 메뉴 닫기 |
| `doLogout` | 로그아웃 |
| `openMobileDrawer` | 모바일 드로어 열기 |
| `closeMobileDrawer` | 모바일 드로어 닫기 |
| `showRoleSwitch` | 역할 전환 UI |
| `switchRole` | 역할 전환 실행 |
| `checkFirestoreConnection` | Firestore 연결 진단 |

---

## 🔐 로그인 / 회원가입

| 함수 | 설명 |
|------|------|
| `showForgotPasswordModal` | 비밀번호 찾기 모달 |
| `submitForgotPassword` | 비밀번호 재설정 이메일 전송 |
| `renderLogin` | 로그인 화면 |
| `selectLoginRole` | 로그인 역할 선택 |
| `backToRoleSelect` | 역할 선택으로 돌아가기 |
| `renderNotifications` | 알림 전체 페이지 |
| `toggleNotifFilter` | 알림 필터 토글 |
| `markAllNotifsAndRefresh` | 전체 읽음 처리 |
| `renderSetup` | 최초 관리자 설정 |
| `renderRegister` | 회원가입 화면 |

---

## 🛠️ 관리자

| 함수 | 설명 |
|------|------|
| `renderAdminDashboard` | 관리자 대시보드 |
| `renderAdminCalendar` | 관리자 캘린더 |
| `renderAdminDataCleanup` | 데이터 정리 화면 |
| `saveAutoCleanupSettings` | 자동삭제 설정 저장 |
| `previewCleanup` | 삭제 미리보기 |
| `executeCleanup` | 데이터 삭제 실행 |
| `renderAdminCancelLogs` | 취소 이력 조회 |
| `filterCancelLogs` | 취소 이력 필터 |
| `renderAdminUsers` | 사용자 관리 |
| `loadLoginLogs` | 로그인 로그 조회 |
| `renderUserList` | 사용자 목록 렌더링 |
| `filterUsers` | 사용자 검색 필터 |
| `changeUserRole` | 사용자 역할 변경 |
| `adminDeleteUser` | 사용자 삭제 |
| `openEditUserModal` | 사용자 수정 모달 |
| `saveUserEdit` | 사용자 정보 저장 |
| `renderAdminOpenJobs` | 전체 오픈잡 보기 |
| `renderAdminJobs` | 전체 시공현황 |
| `renderAdminStatusTabs` | 상태 탭 렌더링 |
| `adminSelectTab` | 탭 선택 |
| `renderAdminJobCards` | 관리자 시공건 카드 |
| `renderAdminJobDetail` | 관리자 시공건 상세 |
| `adminCancelJob` | 관리자 시공건 취소 |
| `adminDeleteJob` | 관리자 시공건 삭제 |
| `toggleAdminSortDir` | 정렬 방향 토글 |
| `filterAdminJobs` | 관리자 시공건 필터 |

---

## 🏢 업체

| 함수 | 설명 |
|------|------|
| `renderCompanyDashboard` | 업체 대시보드 |
| `saveJobDraft` | 시공요청 임시저장 |
| `restoreJobDraft` | draft 복원 |
| `renderCompanyJobNew` | 시공요청 등록 화면 |
| `renderCompanyJobs` | 내 시공건 목록 |
| `renderCompanyJobList` | 시공건 목록 렌더링 |
| `cjGoPage` | 페이지 이동 |
| `filterCompanyJobs` | 시공건 필터 |
| `openPrefRegionPicker` | 선호지역 설정 |
| `applyPrefRegion` | 선호지역 적용 |
| `removePrefRegion` | 선호지역 제거 |
| `renderPrefRegionTags` | 선호지역 태그 렌더링 |
| `saveSH` | 최근검색 저장 |
| `delSH` | 최근검색 삭제 |
| `showSH` | 최근검색 표시 |
| `hideSH` | 최근검색 숨기기 |
| `exportJobsExcel` | 시공건 Excel 내보내기 |
| `exportSettleExcel` | 정산 Excel (업체) |
| `exportSettleInstallerExcel` | 정산 Excel (기사) |
| `renderCompanyJobDetail` | 업체 시공건 상세 |
| `loadRegularBadges` | 단골 배지 로드 |
| `renderCompanyJobEdit` | 시공건 수정 화면 |
| `deleteCompanyJob` | 시공건 삭제 |
| `repostCancelledJob` | 취소건 재게시 |

---

## 👷 시공기사

| 함수 | 설명 |
|------|------|
| `renderInstallerDashboard` | 기사 대시보드 |
| `renderInstallerMyJobs` | 내 시공 목록 |
| `renderInstallerJobList` | 시공건 목록 렌더링 |
| `filterInstallerJobs` | 내 시공건 필터 |
| `renderInstallerJobDetail` | 기사 시공건 상세 |
| `acceptJob` | 시공건 신청 |
| `doAcceptJob` | 시공건 신청 실행 |
| `approveInstaller` | 기사 배정 승인 |
| `openApplicantChat` | 신청자 채팅 열기 |
| `initApplicantChatInstaller` | 신청자 채팅 초기화 |
| `sendApplicantChatMsgInstaller` | 신청자 채팅 전송(기사) |
| `sendApplicantChatMsg` | 신청자 채팅 전송(업체) |
| `rejectApplicant` | 기사 신청 거절 |
| `doRejectApplicant` | 기사 거절 실행 |
| `blockInstaller` | 기사 차단 |
| `unblockInstaller` | 기사 차단해제 |
| `viewInstallerProfile` | 기사 프로필 보기 |

---

## 🔄 공통 기능

| 함수 | 설명 |
|------|------|
| `renderCancelRequestBanner` | 취소요청 배너 |
| `requestCancelJob` | 취소 요청 |
| `withdrawCancelRequest` | 취소 요청 철회 |
| `agreeCancelRequest` | 취소 동의 |
| `rejectCancelRequest` | 취소 거절 |
| `updatePriceOnly` | 단가만 수정 |
| `rejectInstaller` | 배정 거절 |
| `saveTimeSlot` | 시간 슬롯 저장 |
| `previewAfterPhotos` | 완료사진 미리보기 |
| `formatFileSize` | 파일 크기 포맷 |
| `checkFileSize` | 파일 크기 검사 |
| `fileToBase64` | 파일 → Base64 변환 |
| `filesToBase64WithProgress` | 다중파일 변환+진행률 |
| `renderFileInputInfo` | 파일 입력 정보 렌더링 |
| `uploadAfterPhotos` | 완료사진 업로드 |
| `completeDone` | 시공완료 처리 |
| `markJobDone` | 완료 상태 저장 |
| `renderHistorySection` | 변경이력 렌더링 |
| `downloadJobFile` | 파일 다운로드 |
| `openPrintSummary` | 인쇄/요약 모달 |
| `copyJobAndNew` | 시공건 복사 등록 |
| `submitQuickCopy` | 복사 등록 실행 |
| `openCompletionCert` | 완료확인서 보기 |
| `printCompletionCert` | 완료확인서 인쇄 |
| `showReasonModal` | 사유 입력 모달 |
| `getCompanyColor` | 업체별 색상 |
| `getHolidayName` | 공휴일명 조회 |

---

## 📅 캘린더

| 함수 | 설명 |
|------|------|
| `renderCalendar` | 캘린더 공통 렌더링 |
| `calMove` | 월 이동 |
| `calSelectDay` | 날짜 선택 |
| `calGoToDate` | 날짜로 이동 |
| `calGoToToday` | 오늘로 이동 |
| `calCloseFullscreen` | 전체화면 닫기 |
| `calToggleExpand` | 날짜칸 확장 |
| `renderCompanyCalendar` | 업체 캘린더 |
| `renderInstallerCalendar` | 기사 캘린더 |
| `renderCompanyApprovals` | 업체 배정승인 탭 |

---

## 💰 정산

| 함수 | 설명 |
|------|------|
| `renderCompanySettlement` | 업체 정산 화면 |
| `renderSettleGroupsCompany` | 업체 정산 그룹 렌더링 |
| `renderSettleGroupsCompanyDone` | 업체 정산완료 렌더링 |
| `companyMarkSent` | 정산 송금완료 처리 |
| `installerConfirmSettle` | 기사 정산 확인 |
| `markSettleDisputed` | 정산 분쟁 처리 |
| `filterSettleCompany` | 업체 정산 필터 |
| `renderInstallerSettlement` | 기사 정산 화면 |
| `renderSettleGroupsInstaller` | 기사 정산 그룹 렌더링 |
| `renderSettleGroupsInstallerDone` | 기사 정산완료 렌더링 |

---

## 🔍 오픈잡 검색

| 함수 | 설명 |
|------|------|
| `openChatRoom` | 채팅룸 열기 |
| `renderChatList` | 채팅 목록 |
| `toggleChatMenu` | 채팅 메뉴 토글 |
| `renderInstallerOpenJobs` | 오픈잡 검색 화면 |
| `getStatusBorderColor` | 상태별 테두리 색상 |
| `renderOpenJobCards` | 오픈잡 카드 렌더링 |

---

## 🗺️ 지역 데이터 + 필터

| 함수/데이터 | 설명 |
|-------------|------|
| `SIDO_LIST` | 전국 시/도 목록 (정적 데이터) |
| `SIGUNGU_MAP` | 전국 시/군/구 매핑 (정적 데이터) |
| `matchSido` | 주소에서 시/도 매칭 |
| `openRegionPicker` | 지역 선택 모달 |
| `updateRpSigungu` | 시/군/구 목록 갱신 |
| `updateRpPreview` | 선택 미리보기 갱신 |
| `applyRegionFilter` | 지역 필터 적용 |
| `applyMyRegions` | 내 선호지역 필터 |
| `filterOpenJobs` | 오픈잡 전체 필터 |
| `resetOpenFilter` | 필터 초기화 |
| `toggleOpenFilter` | 필터 패널 토글 |

---

## 🏠 주소검색 + 공지

| 함수 | 설명 |
|------|------|
| `openAddrSearch` | 카카오 주소 검색 |
| `openImg` | 이미지 모달 |
| `renderNotices` | 공지사항 (사용자) |
| `toggleNoticeContent` | 공지 내용 토글 |
| `renderAdminNotices` | 공지 관리 (관리자) |
| `loadAdminNotices` | 공지 목록 로드 |
| `openNoticeForm` | 공지 작성/수정 |
| `submitNotice` | 공지 저장 |
| `deleteNotice` | 공지 삭제 |

---

## ⚡ 자주 수정하는 항목 빠른 찾기

| 작업 내용 | grep 키워드 |
|-----------|-------------|
| 시공건 등록 폼 수정 | `renderCompanyJobNew` |
| 시공건 수정 폼 수정 | `renderCompanyJobEdit` |
| 업체 시공건 상세 수정 | `renderCompanyJobDetail` |
| 기사 시공건 상세 수정 | `renderInstallerJobDetail` |
| 오픈잡 카드 UI 수정 | `renderOpenJobCards` |
| 오픈잡 필터 수정 | `filterOpenJobs` |
| 정산 로직 수정 | `companyMarkSent` |
| 캘린더 수정 | `renderCalendar` |
| 네비바 수정 | `renderNav` |
| Firestore 쿼리 수정 | `^const FS` |
