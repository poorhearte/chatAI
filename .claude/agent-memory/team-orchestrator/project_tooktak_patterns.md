---
name: tooktak 프로젝트 구조 패턴 및 모듈화 전략 분석
description: tooktak(시공관리 PWA) index.html 단일 파일 구조의 핵심 패턴 및 모듈화 전략 근거
type: project
---

## 프로젝트 구조 (2026-04-10 기준)

- 단일 파일: `public/index.html` 9,029줄
- Firebase PWA (Auth + Firestore + FCM + Storage)
- ES Module 방식으로 CDN에서 Firebase SDK import (`type="module"`)
- Supabase 마이그레이션 예정 (시기 미정)

## 핵심 수치

- `render*` async 함수: 29개 (renderAdminDashboard ~ renderAdminNotices)
- `window.*` 등록 함수: 350건+
- `innerHTML` 사용: 204회 (대부분 render 함수 내 HTML 문자열 생성)
- `esc()` XSS 방어 호출: 114회
- `currentUser` / `currentUserData` 참조: 169회

## 구조적 특성

- `FS` 객체: Firestore 래퍼 서비스 레이어 (약 200줄), `_userCache`/`_jobCache` 내부 캐시 보유
- `AuthService` 객체: Firebase Auth 래퍼
- `navigate(view, params)` + `render(view, params)` SPA 라우터
- 전역 상태: `let currentUser`, `let currentUserData` — 클로저로 모든 함수가 직접 참조
- CSS: `<style>` 태그 내 약 830줄 (다크모드, 반응형 포함)

## 모듈화 전략 결정 사항

1. CSS 분리, utils 분리, FS 객체 분리는 즉시 가능 (위험도 낮음)
2. render 함수 분리는 Supabase 이전 이후로 미루는 것이 효율적
3. FS 객체가 이미 추상화 레이어 역할을 하므로 Supabase 이전 시 FS 내부만 교체하면 됨
4. window.* → addEventListener 이벤트 위임 전환은 가장 마지막에

## 알려진 보안/품질 이슈

- Firebase apiKey, FCM VAPID Key가 index.html에 하드코딩 (Firebase 정책상 클라이언트 노출은 허용되나 환경변수 관리 권장)
- `confirm()` native dialog 10건 (UX 일관성 부재)
- `innerHTML` + 미이스케이프된 변수 혼용 일부 존재 (err.message, e.message 등)
- `autoCleanupConfirmedJobs` 함수가 관리자 로그인 시 30일 이상된 DONE 시공건 자동 삭제 — 데이터 손실 위험

## Why / How to apply

**Why:** 단일 파일 구조로 Firebase 클로저 의존성이 깊어 파일 분리 시 currentUser/currentUserData 공유 방법 결정이 핵심 과제.

**How to apply:** 이 프로젝트 분석 시 FS 추상화 레이어의 완성도를 먼저 확인. render 함수 분리 요청이 오면 currentUser 의존성 처리 방법(Context 패턴, 모듈 수준 변수, 파라미터 주입)을 먼저 논의할 것.
