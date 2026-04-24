    ---
name: tooktak-orchestrated-workflow
description: 요청을 먼저 작업 프롬프트로 구조화한 뒤 team-orchestrator를 통해 코드 생성, 수정, 검토까지 수행하는 통합 실행 스킬
---

# 🤖 Claude Code 프로젝트 설정 — tooktak

## 에이전트 팀 구성

이 프로젝트는 5개의 전문 에이전트로 구성된 팀을 사용합니다.

| 에이전트 | 역할 |
|---------|------|
| `team-orchestrator` | 헤드 에이전트 - 팀 전체 조율 |
| `html-css-js-reviewer` | HTML/CSS/JS 코드 품질 검토 |
| `web-security-auditor` | 보안 취약점 검사 |
| `code-bug-fixer` | 버그 탐지 및 수정 |
| `frontend-test-validator` | 테스트 검증 |

---

## 에이전트 자동 실행 규칙

### 팀 전체 검토가 필요한 경우 → @team-orchestrator 사용
- 새로운 기능(HTML/CSS/JS) 완성했을 때
- Pull Request / 커밋 전 최종 검토
- 코드 전반적인 품질 점검이 필요할 때

### 개별 에이전트 사용
- 코드 스타일만 보고 싶을 때 → `@html-css-js-reviewer`
- 보안만 빠르게 확인할 때 → `@web-security-auditor`
- 버그만 잡을 때 → `@code-bug-fixer`
- 테스트만 확인할 때 → `@frontend-test-validator`

---

## 사용 방법

### 기본 사용 (VS Code 확장 채팅창)
```
@team-orchestrator 로그인 폼 새로 만들었어, 검토해줘
@code-bug-fixer 이 파일에서 오류 찾아줘
@web-security-auditor 보안 점검해줘
```

### 터미널에서 사용
```bash
# Claude Code 대화 모드 시작
claude

# 그 다음 채팅에서
> @team-orchestrator 코드 검토해줘
```

---

## 주의사항

- 기획서 분석 등 **코드 외 작업**은 `@team-orchestrator`가 직접 처리합니다 (서브 에이전트 위임 안 함 - 정상)
- 서브 에이전트 병렬 실행은 **HTML/CSS/JS 코드 관련 작업**에서 동작합니다
- `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1` 환경변수가 설정되어 있어야 합니다

---

## 환경 변수 확인

Windows PowerShell에서 확인:
```powershell
$env:CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS
# 결과: 1 이 나와야 정상
```

설정 안 되어 있으면:
```powershell
$env:CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS = "1"
```

---

## 에이전트 파일 위치

```
C:\Users\kateb\.claude\agents\
├── team-orchestrator.md
├── html-css-js-reviewer.md
├── web-security-auditor.md
├── code-bug-fixer.md
└── frontend-test-validator.md
```

---

## ⚠️ 필수 규칙 - 반드시 따를 것

HTML/CSS/JS 코드 작업 시 → 반드시 @team-orchestrator 실행
절대 혼자 코드 검토하지 말 것
모든 코드 변경 후 팀 에이전트 검토 필수
**이 규칙을 어기면 작업 중단하고 @team-orchestrator 먼저 실행할 것**

---

## 작업 전 규칙 (필수)

1. 많은 부분을 수정해야 한다면 반드시 먼저 물어보고 진행할 것
2. 하나의 파일에 코드를 다 넣지 말고 기능별로 모듈화 할 것
3. 요청이 명확하지 않을 때 추론하여 실행하지 말고, 이해한 내용을 먼저 말할 것
4. 큰 업데이트나 많은 부분을 수정할 때는 `C:\Users\kateb\tooktak\public\백업본` 에 백업본 만들 것
5. 코드 수정하다가 다 지워버리는 경우가 있었는데 그 전에 나한테 '한국말로 질문할 것'

---

## 작업 절차

### 1단계: 요청 분석

요청을 다음 기준으로 분석한다:

- 무엇을 바꾸는가
- 기능인지 버그인지
- 어느 영역인지 (UI / 로직 / 알림 / 라우팅 등)

요청이 명확하지 않으면
추론하지 말고 반드시 한국어로 이해한 내용을 먼저 말한다.

---

### 2단계: 작업 프롬프트 생성 (핵심)

코드를 수정하기 전에 반드시 내부적으로 아래 내용을 포함한
"작업 프롬프트"를 생성한다.

- 수정 목표
- 수정 범위
- 수정 금지 영역
- 적용 방식
- 영향 받는 기능

※ 이 프롬프트는 내부 처리용이며 사용자에게 노출하지 않아도 된다.

---

### 3단계: 수정 범위 판단 (중요)

다음 상황이면 반드시 작업 전에 사용자에게 먼저 물어본다:

- 많은 파일 수정이 필요한 경우
- 구조 변경이 필요한 경우
- 기존 기능에 영향이 갈 가능성이 있는 경우

---

### 4단계: team-orchestrator 실행

생성한 작업 프롬프트를 기준으로
team-orchestrator를 실행하여 작업을 수행한다.

직접 코드 작성은 금지한다.

---

### 5단계: team-orchestrator 내부 역할

- code-bug-fixer → 코드 생성 및 수정
- html-css-js-reviewer → 코드 품질 및 구조 검토
- web-security-auditor → 보안 검토
- frontend-test-validator → 기능 검증

---

### 6단계: 코드 작성/수정 규칙 (필수)

다음 규칙은 절대적으로 지켜야 한다:

1. 하나의 파일에 코드를 몰아서 작성하지 말고 기능별로 모듈화할 것
2. 요청한 부분만 수정하고 다른 기능은 절대 건드리지 말 것
3. 기존 함수명, 변수명, 구조를 최대한 유지할 것
4. 임의 리팩토링 금지
5. 불필요한 코드 정리 금지
6. 기존 UI/로직을 건드리지 말 것

---

### 7단계: 안전 규칙 (필수)

다음 상황에서는 반드시 작업을 멈추고 한국어로 질문한다:

- 코드가 크게 삭제될 가능성이 있는 경우
- 기존 구조를 잘못 이해했을 가능성이 있는 경우
- 파일 전체를 수정해야 하는 경우

---

### 8단계: 백업 규칙 (필수)

코드 수정이 발생할 때마다 반드시 아래 경로에 백업본을 생성한다:

`C:\Users\kateb\tooktak\public\백업본`

---

### 9단계: 결과 보고 방식

작업 완료 보고는 반드시 아래 형식으로 한다:

1. 수정 내용
2. 수정 파일
3. 사용자 체감 변화
4. 추가 확인 필요 사항

---

## tooktak 프로젝트 전용 규칙

1. 단순 질문 응답이나 코드를 건드리지 않은 경우에만 팀 에이전트 생략 가능
2. 앱 업데이트 방법은 새로고침 외의 방법은 절대로 제시하지 않는다
3. 새로 추가하거나 수정하는 기능 외의 다른 곳은 절대로 건들지 않는다
4. 많은 부분 수정 시 반드시 먼저 질문
5. 요청이 불명확하면 추론하지 말고 먼저 확인
