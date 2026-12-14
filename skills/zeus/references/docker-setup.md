# Docker Setup — Phase 4 상세 절차

Zeus Phase 4에서 Docker 환경 구성 및 컨테이너 실행 절차.

---

## Source-only module precondition

Zeus 본문의 `Source-only internal module resolution (mandatory)` 우선순위(프로젝트 exact 파일 →
현재 런타임 active root exact 파일 → 전역 `SKILLS-CATALOG.md`의 유일한 행과 정확한
`읽을 경로`)로 `docker-deploy`를 해석합니다.
그 `SKILL.md`의 부모를 `docker_deploy_root`로 두고, Dockerfile/Compose/배치 파일 계약에
필요한 모든 `references/`를 `${docker_deploy_root}/references/...`에서 읽습니다.

이는 이름 기반 slash command나 등록 스킬 호출이 아닙니다. 행·파일·필수 reference를 읽지 못하면
`BLOCKED: docker-deploy source module unavailable`을 zeus-log.md에 남기고 dev server로
폴백합니다. Phase 4는 `weak`이며 최종 SUCCESS 근거가 될 수 없습니다.

## 로컬 QA 환경 선택

Phase 4는 현재 실행을 위한 **로컬 테스트** 범위입니다. `docker-deploy`의 프로젝트 분석과
Dockerfile·Compose 계약을 적용하되 공개 배포, 기존 환경 재설치·초기화, 운영 DB 덤프·복원은 실행하지 않습니다.
DB·큐는 명세와 실제 앱이 요구할 때만 격리된 테스트 데이터로 준비합니다.
Playwright 설정은 브라우저를 사용하는 검사에만 적용합니다.

1. 모듈 로드 후 Docker 설치와 실제 실행 가능 여부를 구분합니다. 미설치는 아래 개발 서버 경로로 갑니다.
2. 프로젝트의 기존 Compose와 모듈 산출물(`docker-images/docker-compose.yml`)을 확인합니다.
   실행할 파일의 실경로를 `compose_file`로 고정합니다. 파일이 없거나 배포 전용이면 모듈의 해당
   템플릿과 Phase 0 기술 스택을 바탕으로 테스트용 파일을 별도 생성하고 경로를 확인합니다.
3. 새 환경은 기존 리소스와 겹치지 않는 실행별 `compose_project`를 사용합니다. 시작 전에 실제 적용될
   설정에서 고정 컨테이너명·공유 볼륨·외부 서비스·포트 충돌을 확인합니다. 격리에 맞지 않으면
   원본을 보존하고 테스트용 파일에서 분리합니다. 기존 프로젝트를 먼저 내리거나 점유자를 종료하지 않습니다.
4. 호스트에서 접근할 테스트 대상만 `127.0.0.1`에 바인딩합니다. 호스트 포트는 동적 할당 또는 빈 포트를
   사용합니다. 충돌 시 다른 빈 포트를 선택하고, 고정 포트가 필수이면 해당 검사를 차단 사유와 함께 남깁니다.

## 실행과 인계

- 재개 시 기존 기록의 실행 ID, 대상 버전, 환경, 서버 식별자와 실제 응답을 먼저 대조합니다.
  동일 대상이 정상이면 재기동 없이 재사용합니다. 사용자가 제공한 기존 테스트 서버는 확인된 범위에서만
  사용하고 `owner=external`로 남깁니다. 기존 서버의 응답만으로 Compose 실행을 증명하지 않습니다.
- 신규 Compose는 `docker compose -p "{compose_project}" -f "{compose_file}" up -d --build`로 기동합니다.
  `docker compose -p "{compose_project}" -f "{compose_file}" port "{service}" "{container_port}"`로
  실제 바인딩을 확인합니다. 개발 서버는 프로젝트 실행 명령에 격리된 주소·포트를 전달합니다.
- 배포용 사전 빌드 이미지를 쓴다면 현재 구현이 포함됐는지 확인합니다. 서비스별 실제 `baseURL`에서
  명세의 헬스 경로·기대 응답을 확인합니다(최대 120초, 2초 간격). 실패 시 같은 프로젝트와 파일로
  로그를 확인하고, 원인과 남은 예산이 허용하면 1회 재시도합니다. 비밀값은 출력하지 않습니다.
- `phases.docker.result`와 `zeus-log.md`에 실행 ID, 대상 버전, 시도별 모드·결과, `owner`,
  `compose_file`·`compose_project`·서비스·컨테이너 ID 또는 개발 서버 PID·시작 시각, 실제 `baseURL`,
  헬스체크와 정리 상태를 기록합니다. 시작 직후부터 소유 자원을 추적하고 부분 실패도 남깁니다.
  Minos에 이 기록과 실제 URL을 전달합니다. 새로 시작한 자원만 `owner=zeus`입니다.

## 정리

QA와 필요한 재검증이 끝나거나 실행이 실패·중단되면 Zeus가 이번 실행에서 시작한 자원만 정리합니다.
실행 ID와 컨테이너 ID·프로젝트·파일 또는 PID·시작 시각을 다시 대조합니다.
일치한 자원만 중지하고 이번에 만든 임시 컨테이너와 다른 사용자가 없는 전용 네트워크만 제거합니다.
다른 프로젝트·프로세스와 기존 데이터는 보존합니다. 소유권 불명, 정리 실패 또는 명시된 유지 요청은
이유와 남은 자원을 기록합니다. 인계 후에는 실제 상태를 다시 확인합니다.

## 폴백 조건

| 상황 | 대응 |
|------|------|
| Docker 미설치 | 개발 서버로 전환하고 실행 근거와 Docker 미설치를 기록 |
| 모듈·필수 참조 로드 실패 | `BLOCKED`와 Phase 4 `weak`을 기록하고 개발 서버로 폴백 |
| 모듈 수행 실패·Compose 경로 불명·기동 또는 헬스체크 실패 | `FAILED`와 Phase 4 `weak`을 기록하고 개발 서버로 폴백 |

실패한 경로의 증거 등급은 개발 서버가 정상이어도 유지합니다. 서버 실행 시도와 실제 결과를
`zeus-log.md`에 남기고, 실행할 수 없으면 사유와 의존 검사 `NOT RUN`을 기록합니다.
