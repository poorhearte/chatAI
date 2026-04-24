#!/bin/bash
FILE=$(python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('tool_input',{}).get('file_path',''), end='')" 2>/dev/null)
if echo "$FILE" | grep -qiE '\.(html|css|js)$'; then
  echo '{"systemMessage":"HTML/CSS/JS 파일 수정됨: 반드시 @team-orchestrator 실행!","hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"CLAUDE.md 필수 규칙: HTML/CSS/JS 파일을 수정했습니다. 반드시 @team-orchestrator를 실행하여 팀 에이전트 검토를 받아야 합니다."}}'
fi
