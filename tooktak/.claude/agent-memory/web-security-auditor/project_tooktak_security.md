---
name: tooktak 프로젝트 보안 감사 결과
description: public/index.html 보안 취약점 감사 결과 — 재감사 시 비교 기준 및 반복 패턴 기록
type: project
---

2026-04-06 감사 완료. public/index.html (497KB, 약 8000줄) 단일 파일 SPA.

**핵심 발견 사항:**
- esc() 함수 자체는 존재하고 잘 구현되어 있으나, 일부 누락된 곳에서 XSS 위험
  - 누락 위치: 채팅 senderName(라인 1383), j.notes 테이블 셀(라인 3329, 3877)
  - 올바르게 적용된 곳: m.text, companyName, regionSiGunGu 등 대부분
- Firebase apiKey 하드코딩 (라인 928) — 키 자체는 클라이언트 노출이 구조적 특성이나 보안 규칙 강화 필요
- switchRole() 함수가 클라이언트에서 role 필드를 직접 수정 가능 (라인 2684)
- 외부 CDN 4개 스크립트 SRI 없음 (라인 97~100)
- CSP 미설정
- dbg() 함수 프로덕션에서 이메일/역할 정보 콘솔 출력 (라인 1757)

**Why:** 팀 보안 검토 요청 (index-review 팀)

**How to apply:** 재감사 시 위 라인 번호부터 확인. esc() 누락 패턴이 반복될 수 있으므로 새 innerHTML 삽입 코드 추가 시 우선 확인.
