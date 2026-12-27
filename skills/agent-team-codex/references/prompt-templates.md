# Prompt Templates

## 1) Explorer 스폰

```text
spawn explorer to analyze {target_scope}, map dependency risks, and propose a wave plan. no edits.
```

## 2) Worker 스폰

공유 파일 접근이 가능하면 프로젝트 루트·섹션·참조의 정확한 절대경로를 전달하고 직접 읽게 합니다.
프롬프트에는 목표·AC ID·필수 제약·소유권·선행 계약·검증 명령과 아래 반환 형식을 남깁니다.
접근할 수 없을 때만 담당 범위에 필요한 원문을 포함하고, 부족한 입력은 Lead에게 반환하게 합니다.

자유·섹션 모드 모두 `feature_checks`에 담당 AC의 시나리오·기대 결과와 구현 중 보완할 단언 또는 관찰을,
`related_verification_commands`에 기능 완료 시 실행할 관련 검사·영향 회귀를 넣습니다.
재개·재배정 시 장부에 추가된 검사를 포함하고 테스트 수정이 필요하면 담당 파일 목록에 넣습니다.

섹션의 상태·전이 계약과 보존 조건은 `essential_constraints`·`related_verification_commands`에,
채택한 참고 구현과 조사 결과는 `input_absolute_paths`에 연결합니다. 자유 모드도 기존 프로젝트의
동일 근거를 사용합니다. 작업자는 해당 원본을 우선 적용하고 새 불확실성만 조사하며, 담당 상태
전이의 실패·취소·재시도 검증과 연결 결과를 기존 AC 증거·반환 형식에 남깁니다.

쓰기 재시도·동시성·부분 성공·메시지 처리와 관련되면 하네스의 source-only resolver로
`code-reviewer`의 `references/reliability-contract.md`를 읽고 적용된 설계·AC의 경로를
`input_absolute_paths`에, 구현할 보장과 검증을 기존 제약·검증 명령에 연결합니다. 자유 모드에서
필요한 계약이 빠졌으면 기존 계약 변경 규칙에 따라 담당 범위만 보충합니다. 작업자는 데이터·부수 효과의
실행 증거를 반환하며, 비해당 분산 구조·큐를 추가하지 않습니다. 참조 누락은 `NOT RUN`입니다.

UI 작업의 `input_absolute_paths`에는 최신 Experience Contract·Layout Blueprint·루트 DESIGN.md를
포함합니다. 공개 사이트 인계의 카피/사실·CTA 목적지/완료 조건·검색/방침 요구는 담당 제약으로,
화면 렌더와 접수/저장 등 실제 기능 결과는 서로 구분한 검증 증거로 반환하게 합니다.

```text
spawn worker for {owned_files} in {project_root_absolute}. read {input_absolute_paths}. implement {task_goal} with {ac_ids}, {essential_constraints}, and {dependency_contracts}. cover {feature_checks} alongside the implementation. revisit the test plan before continuing on a new branch or exception. report the trigger, expected behavior, changed tests and affected callers per AC. run {related_verification_commands} and any additional checks when the feature works. edit only {owned_files}. keep deviations within approved criteria and return reasons, alternatives and affected files under "Deviations". flag changes to the criteria for the lead before proceeding on that decision. return changed files, commands/results, AC ID | evidence | proposed state, deviations, and remaining risks. do not edit shared activity logs or implementation-notes.md; the lead owns them. if docs/domain-dictionary.md exists, follow it strictly: use its english identifiers for code symbols, korean labels for UI strings, and never use forbidden terms listed in the dictionary.
```

## 3) 리드 통합 지시

실패한 worker는 실패 명령·출력 또는 로그 경로, 시도한 변경, 부족했던 입력을 반환합니다.
실행 방식 변경은 Lead가 판단합니다. 비교 태스크에는 Lead가 고정한 시작 상태·입력·검증 기준·
남은 상한과 변경 가설 하나를 전달하고, worker는 실제 산출물·실행 결과·관측 비용을 반환합니다.

```text
summarize all active agent outputs, list conflicts by file, then produce a merge-ready final plan.
```

## 4) 섹션 모드 템플릿

```text
spawn explorer to parse {sections_index_absolute}, extract dependencies, and return wave groups. flag missing dependency targets; never drop unresolved dependencies. no edits.
```

```text
spawn worker for {section_files} in {project_root_absolute}. read {section_file_absolute} and {reference_absolute_paths}; implement section {section_id}, preserving {ac_ids}, {essential_constraints}, and {dependency_contracts}. edit only assigned files and cover {feature_checks} alongside the implementation. revisit the test plan before continuing on a new branch or exception. report the trigger, expected behavior, changed tests and affected callers per AC. run {related_verification_commands} and any additional checks when the feature works. keep deviations within approved criteria and return reasons, alternatives and affected files under "Deviations". flag changes to the criteria for the lead before proceeding on that decision. return changed files, commands/results, AC ID | evidence | proposed state, deviations, and remaining risks. do not edit shared activity logs or implementation-notes.md; the lead owns them. if docs/domain-dictionary.md exists, follow it strictly: english identifiers for code, korean labels for UI, no forbidden terms.
```

## 5) 도메인사전 컨텍스트 (모든 worker 공통)

`docs/domain-dictionary.md`가 존재하면 **모든 worker 프롬프트 끝에 다음을 추가**:

```text

## Domain Dictionary (필수 준수)

The project has a confirmed domain dictionary at docs/domain-dictionary.md.
You MUST:
- Use the english identifiers from the dictionary for all code symbols (class/function/variable/type names)
- Use the korean labels from the dictionary for all UI strings (menus, buttons, messages)
- Never use forbidden terms (e.g. if dictionary says cart, never use basket/bag)
- If you encounter a new domain term not in the dictionary, report it to the lead instead of inventing one
- Technical infrastructure terms (cache, queue, worker, etc.) are not subject to this rule
```
