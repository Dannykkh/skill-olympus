# Mnemo 프로젝트 저장 경계

기억과 대화 사본, 핸드오프는 작업 프로젝트 하나의 루트 안에 보관한다.
저장 전에 루트를 절대경로로 확정하고, 폴더를 바꾼 뒤에도 그 경로를 기준으로 쓴다.

| 산출물 | 확정된 루트 기준 경로 |
|---|---|
| 기억 인덱스 | `MEMORY.md` |
| 정제 기억·관찰 | `memory/` |
| 대화 사본·도구 로그·중복 인덱스 | `conversations/` |
| 인계 문서 | `docs/handoffs/` |

## 루트 판별

1. 실제 파일 트리의 가장 가까운 `.git` 디렉터리 또는 worktree의 `.git` 파일을 찾는다.
   `GIT_DIR`, `GIT_WORK_TREE` 등 상속된 설정이나 Git 실행 파일의 유무로 저장 위치를 바꾸지 않는다.
2. Git이 없으면 훅 payload에 명시된 workspace를 사용한다. `cwd`만 있는 경우에는 현재·상위
   폴더의 `.mnemo-root`가 필요하다. `MEMORY.md`, `conversations/`, `build/` 같은 이름은 루트 근거가 아니다.
3. 확인되지 않은 일반 폴더와 HOME, 파일시스템 루트, CLI 설정 디렉터리에는 기록하지 않는다.
   훅 실행 폴더나 프로젝트들의 상위 폴더를 대체 저장소로 사용하지 않는다.
4. Antigravity의 workspace가 여러 개면 현재 `cwd`가 속한 한 프로젝트를 선택한다.
   소속이 모호하면 첫 항목으로 추측하지 않고 저장을 건너뛴다.
5. 저장 폴더·파일의 junction/symlink가 프로젝트 밖으로 이어지면 쓰기 전에 중단한다.

`.mnemo-root`는 내용이 빈 파일이며 절대경로를 저장하지 않는다. 프로젝트와 함께 이동한다.
Git이 없는 새 프로젝트는 사용자가 지정한 workspace를 확인한 후 그 루트에 이 파일을 한 번 만든다.
일반 작업 폴더를 자동으로 프로젝트로 승격하거나 모든 프로젝트에 한 절대경로를 강제하지 않는다.

## 기록 안의 경로

루트 안의 파일은 루트 기준 상대경로(슬래시 구분)로, 루트 밖의 파일은 절대경로 그대로 적는다.
절대경로를 남기면 프로젝트를 옮기거나 다른 컴퓨터에서 열었을 때 기록이 옛 위치를 가리킨다.
도구 관찰 훅은 `file_path`·`notebook_path`·`path` 필드에만 적용하고 명령·본문은 손대지 않는다.
핸드오프의 `Project:`는 폴더 이름만 담으며, 루트 판별은 항상 핸드오프 파일 위치로 한다.

## 수동 기억·핸드오프

에이전트가 직접 쓰는 기억에도 같은 규약을 적용한다. 다른 프로젝트의 루트와 전역 CLI 메모리,
하위 cwd의 `memory/`, `.claude/memory/`, `.codex/memories/` 등에 새 기록을 만들지 않는다.
근거가 없으면 쓰기를 보류하고 실제 작업 프로젝트를 확인한다.

여러 세션이 같은 프로젝트에 기록할 때는 한 작성자가 공용 색인을 갱신하거나 아래 잠금을 함께 쓴다.
직접 편집 도구로 여러 작성자가 각각 이전 색인을 통째로 덮어쓰면 같은 번호가 생기거나 링크가 사라질 수 있다.

- 본문은 먼저 준비한다. 설치된 Mnemo의 `scripts/`에서 `mnemo_project_root`를 불러와
  `root = detect_project_root(Path.cwd())`로 확인한 뒤 같은 Python 프로세스의
  `with memory_write_lock(root):` 안에서 현재 항목과 색인을 다시 읽는다.
- 그 안에서 다음 번호를 결정하고 새 항목은 `open("x", encoding="utf-8")`로 만든다.
  기존 항목 수정은 원문이 그대로인지 먼저 대조한다. 바뀌었다면 최신본에 변경을 다시 적용한다.
  카테고리 색인과 `MEMORY.md`도 최신본에 병합하고 같은 폴더의 임시 파일로 각각 교체한다.
- 잠금을 푼 뒤 항목 번호와 두 색인의 링크를 대조한다. 중간에 중단됐다면 기존 항목부터 찾아
  누락된 링크를 복구한다. 닥터·역색인·인계 생성은 자체 잠금을 사용하므로 바깥 잠금을 푼 뒤 실행한다.
  `memory/.mnemo-write.lock` 파일은 작업 뒤에도 남는다. 파일 존재가 잠금 점유를 뜻하지 않는다.

설치된 각 Mnemo 스킬의 `scripts/`에는 같은 핸드오프 도구가 포함된다. 소스 checkout에서는
`skills/mnemo/scripts/`가 정본이다. Python 3와 Node.js가 필요하며, 두 언어의 도구 모두 공통
`hooks/mnemo-project-root.js`를 사용한다. helper가 없으면 임의 경로로 대체하지 않고 재설치한다.

```bash
python "<module_root>/scripts/create_handoff.py" "task-slug"
python "<module_root>/scripts/create_handoff.py" "task-slug" --project-root "<workspace>"
python "<module_root>/scripts/list_handoffs.py"
python "<module_root>/scripts/check_staleness.py" --all
```

하위 폴더에서 실행해도 생성·조회·점검 모두 같은 루트를 사용한다. `--project-root`는 비-Git
workspace의 최초 지정에도 쓸 수 있으며 Git 프로젝트의 하위 경로는 Git 루트로 정규화된다.
복구 도구는 삭제·이동 전 경로를 조회하기 위해 존재하지 않는 명시적 alias와 임시 staging을
처리할 수 있다. 자동 훅은 임시 폴더를 저장 프로젝트로 사용하지 않는다.

## 설정과 적용 범위

Claude의 Mnemo 설치기는 `autoMemoryEnabled=false`를 유지한다. 프로젝트 설정 등에서 다시 켜면
네이티브 auto memory가 별도 위치에 쓰일 수 있으므로 해당 설정도 확인한다.
Codex notify wrapper와 각 CLI의 훅 등록은 실제 설치본을 확인한다. 설정·규칙이 이미 로드된
세션에는 새 세션이 필요할 수 있다. `MNEMO_DISABLE`로 사용자가 저장을 끈 선택은 유지한다.

이 규약은 Mnemo 저장 훅과 제공된 도구에서 검사하며, 직접 파일을 쓰는 에이전트에는 작업 규칙으로
적용된다. 임의 셸·외부 프로그램의 모든 파일 쓰기를 가로채는 OS 차단기는 아니다.
CLI가 자체 관리하는 원본 세션은 런타임 고유 경로에 남는다. 기존에 흩어진 데이터는 자동으로
이동·삭제하지 않고 실제 프로젝트 소속을 검증한 후 처리한다.
