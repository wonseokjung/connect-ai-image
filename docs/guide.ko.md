# connect-ai-image 사용 설명서

명령은 전부 `npx connect-ai-image <명령>` 으로 돌려요(npm 에 올라가기 전에는 `npx github:wonseokjung/connect-ai-image <명령>`). `install-skill` 하고 나면 에이전트가 대신 쳐 줘요.

## 시작
| 명령 | 하는 일 |
|---|---|
| `doctor [--comfy-url 주소] [--bench]` | 당신의 컴퓨터는? 운영체제, 칩이나 그래픽카드, 메모리, 남은 디스크, Node, ComfyUI, ComfyUI가 보는 모델 파일이랑 라이선스, 에이전트, 에고 라이트까지 봐요. `--bench` 는 모델마다 1024x1024 두 장을 그려서 시간을 재요. |
| `demo` | 모델 없이 전체 흐름을 보여 줘요. 다섯 문장으로 막는 거 보여 주고, 미리 그려 둔 그림으로 9개 크기를 만들어요. 다시 쓴 그림이라고 리포트에 적혀요. |
| `models [검색어]` | 이 컴퓨터에 맞는 모델 3개를 라이선스, 받는 크기, 속도랑 같이 골라 줘요. 허깅페이스에서 지금 많이 받는 모델도 보여 줘요. |
| `models get <id> --comfy-dir <폴더> [--yes]` | 파일, 크기, 공식 저장소를 먼저 보여 줘요. `--yes` 를 붙여야만 받아요. |
| `workflow [--model flux2\|zimage\|sdxl] [--test]` | 모델에 맞는 ComfyUI 워크플로우를 만들고, 지금 켜진 ComfyUI 에서 노드랑 파일을 다 검사하고 저장해요. `--test` 는 한 장 그려 봐요. |

## 그리기
| 명령 | 하는 일 |
|---|---|
| `draw "그릴 것" --for <크기> [--style s] [--n 2] [--text "내 말"]` | 비율마다 한 장씩 그려서 원하는 크기마다 맞춰요. |
| `series items.txt --style s --for <크기> [--anchor]` | 스타일 시트 하나로 여러 장. `--anchor` 는 첫 장을 보고 나머지를 맞춰요. |
| `character file.json --scenes "가; 나; 다" --for <크기>` | 만든 캐릭터(`"fictional": true`)로 시트 먼저, 그다음 장면마다. |
| `restyle 사진.jpg --style s` | 구도는 그대로, 느낌만 바꿔요. |
| `resize 사진.jpg --for <크기> [--contain \| --extend]` | 코드로 자르기(AI 안 씀), 여백 넣어 맞추기, 또는 `--extend`: AI가 같은 장면을 그 크기로 다시 그려요(비슷하지만 픽셀까지 같진 않아요). |
| `check <폴더나 파일>` | 크기, 텅 빈 그림, 까만 그림, 깨진 파일, 거의 똑같은 그림. |
| `sheet <결과 폴더>` | 시트 다시 만들기. |
| `guard "문장"` | 그리지 않고 막히는지만 봐요. |

크기(`--for`): `naver_blog` 966x644, `threads` 1080x1350, `x` 1600x900, `linkedin` 1200x627, `instagram_feed` 1080x1350, `instagram_square` 1080x1080, `instagram_story` 1080x1920, `youtube_thumb` 1280x720(글자 없음), `shorts` 1080x1920, `all`, 또는 `가로x세로`. 유튜브 크기만 공식 도움말로 확인했어요. 나머지는 많이 돌리기 전에 플랫폼에서 한 번 봐 주세요.

## 엔진
| 옵션 | |
|---|---|
| `--engine comfy` (기본) | 내 ComfyUI. `--comfy-url` 이나 `COMFY_URL`. `--model flux2\|zimage\|sdxl`. |
| `--engine agent` | `_agent/jobs.json` 을 만들어 두면 에이전트가 자기 그림 도구로 그려서 `save_as` 에 넣어요. 같은 명령을 한 번 더 돌리면 돼요. |
| `--engine browser --site gemini\|chatgpt` | 브라우저에 로그인해 둔 사이트로 몇 장만 그려요. CONNECT AI Browser(`image` 에이전트)가 있으면 그걸 쓰고, 없으면 에고 라이트를 써요. `--engine ego` 도 같아요. 새 작업 공간 하나에서 하고 끝나면 닫아요. 로그인이 안 돼 있으면 멈추고 그 화면을 넘겨요. |

## 다른 직원이랑
| 명령 | 하는 일 |
|---|---|
| `writer <글쓰기 결과 폴더> [--sections]` | `image-plan.json` 을 만들어요. `[image: gen ...]` 줄마다, `--sections` 면 그림 없는 `##` 칸이나 `---` 칸마다 하나씩. 칸마다 `prompt` 를 써 주세요. |
| `writer <글쓰기 결과 폴더> --draw [--style s]` | AI 글쓰기 직원 크기로 그려서 `source/files/` 에 넣고 `post.md` 에 `[image: file ...]` 줄을 넣어요(원래 글은 `post.before-image.md`). 그다음 AI 글쓰기 직원 `build`. |
| `hook --out {out} --w {w} --h {h}` | AI 글쓰기 직원 `imageHook.command` 용. 문장은 표준 입력으로 받고 PNG 하나를 내요. |
| `handoff/images.json` | 결과 폴더마다 있어요. AI 글쓰기 직원이랑 AI 마케터 직원이 이어받아요. 그림마다 `ai_generated`, 엔진, 모델, 라이선스가 있고 `posted` 는 항상 false 예요. |

## 서비스
`serve [--port 8787] [--host 127.0.0.1]`: 페이지 하나랑 `POST /api/draw`(`{prompt, style, size, image?}`). 그리기 전에 먼저 막을 건 막고, 한 번에 하나씩 그려요. 그림은 `out/service/` 에 쌓여요.

## 스킬 설치
`install-skill [--agent claude|codex|antigravity|cursor] [--dry-run]`, 지우기는 `uninstall-skill`. 키트는 `~/.connect-ai/connect-ai-image/<버전>/` 에 복사되고 스킬 파일이 거기를 가리켜요.
