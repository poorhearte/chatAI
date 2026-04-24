---
name: 발주앱 반복 버그 패턴 및 코드 특성
description: 발주앱(hanger-deploy/public/발주앱) 코드 검토에서 반복 발견된 패턴과 구조적 특성
type: project
---

## 주요 구조 특성

- 단일 HTML 파일 + 분리된 JS 파일 구조 (index.html + app.js + js/ 디렉토리)
- Firebase Auth + localStorage + sessionStorage + IndexedDB 4중 저장 구조
- `_GUARD` Set으로 orders/accounts/logs/purchase_requests 배열 삭제 차단
- `DB.set()`이 _GUARD 키에 대해 merge-by-id를 수행 → 삭제 불가 문제
- Firebase compat v10.12.0 사용 (modular SDK 아님)

## 반복 발견 버그 패턴

1. **createdAt 옵셔널 체이닝 누락**: `o.createdAt.startsWith(today)` 형태 — undefined 크래시 위험
2. **totalAmount 타입 불일치**: app.js는 문자열 가정, orders.js는 숫자/문자열 모두 처리 — 두 파일 간 불일치
3. **빈 click 핸들러 누적**: document.addEventListener('click', e=>{}) 패턴으로 빈 핸들러가 남아 있음
4. **이벤트 핸들러 중복 등록**: blur/Enter 키 핸들러가 두 곳에서 등록됨
5. **_GUARD 계정 삭제 차단**: deleteAccount가 로컬에서 제거해도 merge 로직이 복원
6. **isActive 필드 미설정**: 신규 등록 품목에 isActive 필드가 없으면 undefined → falsy로 처리되어 발주 모달·재고 관리에서 필터링됨. getItems()에서 undefined→true 기본값 부여로 해결 (uiUtils.js)
7. **saveOrder의 drawerItems 누락 필드**: db.js saveOrder에서 savedDrawerItems.push() 시 handleOption, displayName, note, subTypeChecked가 저장되지 않아 수정 시 복원 실패

## Firebase Auth 마이그레이션 후 알려진 미결 이슈 (2026-04-07 기준)

- index.html 251번째 줄 `<script>` 여는 태그 누락 (iOS Safari 분기 로직 동작 불능)
- deleteAccount Firebase Auth 미삭제 (삭제된 이메일로 재가입 불가)
- 자동로그인이 onAuthStateChanged 미연동 (Firebase 세션 만료 무시)
- XSS 방어 escHtml 유틸 없음 (innerHTML에 사용자 데이터 직접 삽입)

## Why / How to apply

**Why:** Firebase Auth 마이그레이션은 2026년 4월에 완료되었으나 상태 동기화 레이어(onAuthStateChanged)와 계정 삭제 흐름이 미완성 상태.

**How to apply:** 이 프로젝트 관련 분석 요청 시 위 패턴을 우선 체크. 특히 createdAt 옵셔널 체이닝, totalAmount 타입, _GUARD 삭제 이슈는 거의 확실히 존재하므로 빠르게 식별 가능.
