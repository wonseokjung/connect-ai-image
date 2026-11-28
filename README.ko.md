<p align="center"><img src="docs/banner.jpg" width="100%" alt="AI 멘토 제이, CONNECT AI LAB 의 이미지 AI 에이전트"></p>

<p align="center">
  <b>CONNECT AI LAB</b> · 모두를 위한 AI 교육 · AI education for everyone<br>
  <a href="https://wonseokjung.github.io/connect-ai-image/"><b>교재 보면서 따라 하기</b></a> · <a href="https://www.youtube.com/@CONNECT-AI-LAB">YouTube: CONNECT AI LAB</a> · <a href="https://www.aicitybuilders.com/vibecoding">강의: 비주얼 바이브코딩</a> · <a href="README.md">English</a>
</p>

# connect-ai-image: 이미지 AI 에이전트

**한 문장만 주면 네이버 블로그, 쓰레드, X, 링크드인, 인스타, 유튜브 썸네일 배경, 숏츠 커버까지 플랫폼마다 크기를 맞춰서 그림을 그려 주는 이미지 AI 자동화 에이전트예요. 내 컴퓨터에서, 무료로요.**

```bash
npx github:wonseokjung/connect-ai-image install-skill
```

설치는 이렇게 해요. 에이전트(Claude Code, Codex, Antigravity, Cursor) 채팅창에 위 한 줄을 붙여 넣고 설치해 달라고 하세요. 다 되면 새 채팅을 여시고 이렇게 말해 보세요. "우리 가게 인스타 피드 그림 그려 줘."

직접 깔아야 하는 건 [Node.js](https://nodejs.org) 20.9 이상이랑 코딩 에이전트예요. 내 컴퓨터에서 무료로 그리려면 [ComfyUI](https://github.com/comfyanonymous/ComfyUI)(내 컴퓨터에서 AI 그림을 그리는 무료 프로그램)랑 그림 모델 파일이 하나 있어야 되는데요, 뭘 받아야 되는지는 이 에이전트가 내 컴퓨터를 보고 골라 줘요. 돈 내고 받는 API 키는 필요 없어요.

<p align="center">
  <img src="skill/assets/painter/greet.gif" width="68" alt="도화서 화원 · 인사">&nbsp;
  <img src="skill/assets/painter/draw.gif" width="68" alt="도화서 화원 · 그리는 중">&nbsp;
  <img src="skill/assets/painter/check.gif" width="68" alt="도화서 화원 · 검수">&nbsp;
  <img src="skill/assets/painter/done.gif" width="68" alt="도화서 화원 · 완성"><br>
  <sub><b>도화서 화원</b>(CONNECT AI HQ 픽셀 크루): 인사, 그리기, 검수, 완성 단계마다 채팅에만 나와요. 여러분들 그림 안에는 절대 안 들어가요.</sub>
</p>

## 스킬

전부 제 맥(Apple M5 Max, 64GB) 두 대에서 실제로 돌려서 나온 결과예요. 그림 밑에 크기, 어떤 엔진이 그렸는지, 몇 초 걸렸는지가 다 적혀 있어요.

<table>
<tr>
<td colspan="2" valign="top"><img src="docs/showcase/all-sizes.jpg" width="100%" alt="한 문장으로 플랫폼마다"><br><b>한 문장으로 플랫폼마다</b><br><sub>"책상 위 스탠드 불빛, 노트랑 노트북." 이 한 문장으로 9가지 크기 그림이 나와요. 비율마다 한 장씩 새로 그리고, 같은 비율은 한 장을 같이 써요. 크기를 딱 맞출 때 가장자리만 조금 잘려요.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/series.jpg" width="100%" alt="브랜드 시리즈"><br><b>브랜드 시리즈</b><br><sub>색이랑 빛을 정해 둔 스타일 시트 하나로 월요일부터 금요일까지 다섯 장을 그려요. 한 세트처럼 맞아요. 가게(Gold Hour Coffee)는 실제로 없는 가상 가게예요.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/character.jpg" width="100%" alt="캐릭터 시트"><br><b>캐릭터 시트</b><br><sub>가상 인물 하나로 시트를 먼저 그리고, 그 시트를 보면서 장면마다 그려요. 장면이 바뀌어도 얼굴, 머리, 앞치마가 거의 그대로 가요. 다시 그리는 거라 조금씩은 달라져요. 실제 사람은 안 그려요.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/restyle.jpg" width="100%" alt="스타일 바꾸기"><br><b>스타일 바꾸기</b><br><sub>내 그림을 참고해서 느낌만 바꿔 다시 그려요. 구도는 거의 그대로 가요. 이건 종이 공예 스타일이에요.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/extend.jpg" width="100%" alt="다른 크기로"><br><b>다른 크기로</b><br><sub>크기만 바꿀 때는 AI 없이 프로그램이 바로 잘라요. 옆을 더 그려 넣어야 되면 AI가 같은 장면을 그 크기에 맞춰 다시 그려요. 비슷하게 나오지만 세세한 부분까지 똑같진 않아요.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/ego-gemini.jpg" width="100%" alt="에고 라이트로 제미나이"><br><b>로그인해 둔 사이트로</b><br><sub>에고 라이트(제가 로그인해 두고 쓰는 브라우저)에서 제미나이 앱으로 그려서 받아 와요. 한 장에 31초에서 34초 걸렸어요. 로그인이 풀려 있으면 거기서 멈추고 로그인 화면을 띄워요. 로그인은 직접 해 주세요. 비밀번호는 절대 대신 안 쳐요.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/writer.jpg" width="100%" alt="글쓰기 AI 에이전트랑"><br><b>글쓰기 AI 에이전트랑 같이</b> · <a href="https://github.com/wonseokjung/connect-ai-writer"><code>connect-ai-writer</code></a><br><sub>글쓰기 AI 에이전트가 제 영상으로 쓴 글에서 그림이 비어 있는 칸이랑 <code>[image: gen ...]</code> 표시를 찾아서 그려 넣어요. 제 영상 장면은 그대로 두고요. 그다음에 글쓰기 AI 에이전트 미리보기(build)를 다시 만들면 그림까지 같이 들어가요.</sub></td>
</tr>
<tr>
<td width="50%" valign="top"><img src="docs/showcase/studio.jpg" width="100%" alt="AI Image Studio"><br><b>내 컴퓨터에 이미지 서비스</b><br><sub><code>serve</code> 를 돌리고 브라우저에서 <code>http://127.0.0.1:8787</code> 을 열면 이미지 서비스 페이지가 나와요. 글을 쓰거나 사진을 올리면 스타일 입힌 그림이 나와요. 한글로 써도 돼요. 기본은 내 컴퓨터에서만 열려요.</sub></td>
<td width="50%" valign="top"><img src="docs/showcase/sdxl-test.jpg" width="100%" alt="SDXL 워크플로우 테스트"><br><b>당신의 컴퓨터는?</b><br><sub>점검 명령(<code>doctor</code>)이 내 컴퓨터 칩, 메모리, 저장 공간을 보고 맞는 모델 3개를 골라 줘요. AI 모델이 모여 있는 허깅페이스에서 지금 많이 받는 모델도 라이선스랑 같이 보여 주고요. 모델마다 ComfyUI 작업 순서(워크플로)를 만들어서 검사하고 한 장 그려 봐요. 이 그림은 SDXL 모델로 그려 본 테스트예요.</sub></td>
</tr>
</table>

## 실제로 걸린 시간

제 맥(Apple M5 Max, 메모리 64GB, ComfyUI 0.46)에서 잰 거예요. 같은 칩 맥 두 대에서 쟀어요.

| 무엇을 | 모델 | 시간 |
|---|---|---|
| 1024x1024 한 장 | FLUX.2 [klein] 4B, 4스텝 | 4.0초 (처음 한 번은 모델 올리느라 19.8초) |
| 플랫폼 크기 한 장(약 100만 화소) | FLUX.2 [klein] 4B | 4.5초에서 6초 |
| 참고 그림 보면서 한 장(캐릭터, 시리즈 맞추기) | FLUX.2 [klein] 4B | 16초에서 24초 |
| 1024x1024 한 장 | SDXL base 1.0, 25스텝 | 13.7초 (처음 17.8초) |
| 제미나이 앱 한 장 | 에고 라이트로 | 31.0초, 33.8초 (두 번 쟀어요) |

내 컴퓨터에서는 `npx connect-ai-image doctor --bench`로 똑같이 재 볼 수 있어요.

## 그리는 방법은 세 가지예요

| 엔진 | 돈 | 이럴 때 |
|---|---|---|
| `comfy`(기본) | 0원, 인터넷 없어도 돼요 | 내 컴퓨터 ComfyUI. FLUX.2 [klein] 4B, SDXL, Z-Image |
| `agent` | 쓰고 계신 에이전트 요금 안에서 | 에이전트에 그림 그리는 도구가 있을 때. 그림마다 프롬프트 파일을 만들어 두면 에이전트가 그려서 넣어요 |
| `browser` (또는 `ego`) | 내 계정 그대로 | 브라우저에 로그인해 둔 제미나이 앱, 챗GPT. [ELDO](https://eldobrowser.com)가 깔려 있으면 그걸 쓰고, 없으면 에고 라이트를 써요. 한 번에 몇 장만요. 대량으로 돌리거나 사이트 제한을 피하는 건 안 해요 |

유료 이미지 API는 꺼져 있어요. 켜는 옵션도 없어요.

## 그리기 전에 막는 것

- 실제 사람, 닮은 사람. 사람은 만든 캐릭터만 그려요.
- 가짜 화면 캡처, 가짜 후기, 지어낸 숫자
- 내가 직접 적지 않은 글자. 그림 안 글자는 `--text`로 내가 넣은 문구만 들어가요. 유튜브 썸네일은 글자 없는 배경만 그려요.

문장에 이런 게 보이면 그리기 전에 먼저 막아요. 다 그린 뒤에는 크기가 맞는지, 텅 빈 그림이나 까만 그림, 깨진 파일, 거의 똑같은 그림이 없는지 한 번 더 봐요. 그래도 올리기 전에 얼굴, 글자, 숫자는 한 번 직접 봐 주세요.

## 결과는 어디에 있나요

`out/날짜_이름/` 폴더에 플랫폼마다 폴더가 생기고, `contact_sheet.jpg`(한눈에 보는 시트), `report.md`(엔진, 모델, 시간, 라이선스), `handoff/images.json`(다른 에이전트한테 넘기는 파일)이 같이 나와요. 이 파일을 글쓰기 AI 에이전트랑 마케팅 AI 에이전트가 이어받거든요. 저는 `contact_sheet.jpg` 로 먼저 쭉 훑어보고, 마음에 드는 것만 골라서 직접 올려요. 이 에이전트가 알아서 올리는 일은 없어요.

모델 없이 먼저 구경해 보고 싶으시면 `npx github:wonseokjung/connect-ai-image demo`를 돌려 보세요. 데모에서는 AI 모델이 안 돌아요. 제가 미리 그려 둔 예시 그림을 보여 드리는 거고, 그림마다 어떤 모델이 어느 컴퓨터에서 몇 초 걸렸는지 다 적혀 있어요.

## 나중에 웹에 올리고 싶으시면

웹페이지를 띄우는 `serve`는 기본으로 내 컴퓨터에서만 열려요. 인터넷에 올리는 건 따로 하는 작업이라서, 여러분들이 직접 허락하실 때만 해요. 에이전트한테 부탁하실 때는 이 세 가지를 꼭 같이 말해 주세요. 로그인 붙이기, 한 사람이 하루에 몇 장까지 그릴 수 있는지 정하기, 그림 그리는 컴퓨터(ComfyUI)에 밖에서 바로 접속하지 못하게 막기예요. 사이트 계정(ego 엔진)은 개인용이라서 서비스에는 쓰시면 안 돼요.

<!-- team:start -->
## CONNECT AI LAB의 AI 에이전트 팀 (14) · ELDO 브라우저

AI 에이전트를 오픈소스로 하나씩 만들고 있어요. 필요한 에이전트부터 데려가 쓰거나, [ELDO 브라우저](https://eldobrowser.com)와 [`wonseokjung/eldo`](https://github.com/wonseokjung/eldo)로 14종 전체를 한 번에 설치할 수 있어요 (`npx github:wonseokjung/eldo`).

<table>
<tr><td width="34%" valign="top"><b>ELDO 브라우저 · 통합 허브</b><br><a href="https://eldobrowser.com"><code>eldobrowser.com</code></a> · <a href="https://github.com/wonseokjung/eldo"><code>eldo</code></a></td><td valign="top">AI 에이전트가 일하는 무료 브라우저(macOS 공증 · Windows). 로그인은 한 번, 실행은 AI 에이전트가 맡고 결제와 인증은 대표님께 넘겨요.</td></tr>
<tr><td width="34%" valign="top"><b>AI 자율 회사 본사</b><br><a href="https://github.com/wonseokjung/connect-ai-autonomous-company"><code>connect-ai-autonomous-company</code></a></td><td valign="top">삶과 AI 에이전트, 오토메이션, ELDO 브라우저를 하나로 연결하는 로컬 AI 자율 회사 OS예요.</td></tr>
<tr><td width="34%" valign="top"><b>개발 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-developer"><code>connect-ai-developer</code></a></td><td valign="top">한 문장 주면 가입, DB, 테스트 결제까지 붙은 서비스를 만들고 GitHub와 배포까지 연결해요.</td></tr>
<tr><td width="34%" valign="top"><b>세무회계 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-accountant"><code>connect-ai-accountant</code></a></td><td valign="top">홈택스, 카드, 통장, 메일 영수증을 모아 월 비용표와 세무사님께 드릴 폴더를 만들어요.</td></tr>
<tr><td width="34%" valign="top"><b>마케팅 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-marketer"><code>connect-ai-marketer</code></a></td><td valign="top">내 브라우저에서 24시간 댓글, 리스닝, 유튜브 업로드 마무리를 맡는 마케팅 AI 에이전트예요.</td></tr>
<tr><td width="34%" valign="top"><b>글쓰기 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-writer"><code>connect-ai-writer</code></a></td><td valign="top">영상이나 주제 하나로 리서치하고 플랫폼마다 내 말투로 글과 그림 초안을 써 줘요.</td></tr>
<tr><td width="34%" valign="top"><b>사업 분석 AI 에이전트</b><br><a href="https://github.com/wonseokjung/reversebusiness"><code>reversebusiness</code></a></td><td valign="top">사업 웹사이트 주소 하나 주면 수익 구조를 6칸으로 해부하고 내 버전을 기획해요.</td></tr>
<tr><td width="34%" valign="top"><b>이미지 AI 에이전트</b> · <b>지금 보는 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-image"><code>connect-ai-image</code></a></td><td valign="top">로컬 ComfyUI + FLUX 무료 우선, 브라우저 Gemini/ChatGPT로 플랫폼별 이미지 시리즈를 그려요.</td></tr>
<tr><td width="34%" valign="top"><b>발표 자료 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-slides-web"><code>connect-ai-slides-web</code></a></td><td valign="top">몇 줄 메모나 기존 PPT를 3D 모션 웹 슬라이드와 실제 파워포인트(.pptx) 파일로 만들어요.</td></tr>
<tr><td width="34%" valign="top"><b>Web 3D AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-three"><code>connect-ai-three</code></a></td><td valign="top">말 한마디로 Three.js 인터랙티브 3D 웹페이지와 프레임 정확한 영상까지 같이 만들어요.</td></tr>
<tr><td width="34%" valign="top"><b>모션그래픽 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-motion"><code>connect-ai-motion</code></a></td><td valign="top">글 몇 줄 주면 촬영 없이 83종 씬으로 16:9와 9:16 모션그래픽 영상을 만들어 줘요.</td></tr>
<tr><td width="34%" valign="top"><b>영상 편집 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-video-motion"><code>connect-ai-video-motion</code></a></td><td valign="top">내 영상을 주면 얼굴과 손을 피해서 빈자리에 80종 모션그래픽을 알아서 넣어 줘요.</td></tr>
<tr><td width="34%" valign="top"><b>XR AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-xr"><code>connect-ai-xr</code></a></td><td valign="top">한 문장 주면 메타 퀘스트에서 패스스루 AR과 VR로 열리는 WebXR 앱을 만들어 줘요.</td></tr>
<tr><td width="34%" valign="top"><b>상품 사진 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-product-photo"><code>connect-ai-product-photo</code></a></td><td valign="top">폰 상품 사진 폴더를 넣으면 원본 라벨은 선명하게 살린 플랫폼별 상품컷이 나와요.</td></tr>
<tr><td width="34%" valign="top"><b>번역 AI 에이전트</b><br><a href="https://github.com/wonseokjung/connect-ai-localizer"><code>connect-ai-localizer</code></a></td><td valign="top">한국어 글과 영상 자막을 내 말투 그대로 영어, 일본어, 스페인어 네이티브 글로 다시 써요.</td></tr>
</table>
<!-- team:end -->

---

명령이랑 옵션은 [docs/guide.ko.md](docs/guide.ko.md)에 다 정리해 뒀어요.

라이선스는 MIT + Commons Clause예요. 코드는 다 공개돼 있는데, 판매는 안 되는 라이선스거든요. 내 사업, 내 채널에 마음껏 쓰고 고치고 나눠도 돼요. 그린 그림을 쓰거나 판매하실 때는 그 그림을 그린 모델 라이선스를 꼭 봐 주세요. FLUX.2 [klein] 4B는 Apache-2.0이고, SDXL은 OpenRAIL++(쓰면 안 되는 용도가 적혀 있어요), 사이트로 그린 건 그 사이트 약관을 따라요. `report.md`에 그림마다 적혀 있어요. 안 되는 건 딱 하나예요. 이 도구 자체를 돈 받고 팔거나, 가치의 전부나 대부분이 이 도구에서 나오는 유료 서비스나 강의를 만들어서 파는 거요. 자세한 건 LICENSE를, 같이 쓰는 프로그램이랑 모델은 [NOTICE.md](NOTICE.md)를 보세요.

이런 도구를 내 AI 에이전트로 직접 만드는 법은 [비주얼 바이브코딩](https://www.aicitybuilders.com/vibecoding)에서 알려 드려요.

<table><tr>
<td width="140" valign="top"><img src="docs/brand/jay.jpg" width="128" alt="AI 멘토 제이"></td>
<td valign="top"><b>만든 사람: AI 멘토 제이</b> · CONNECT AI LAB<br>
앞으로도 AI 에이전트를 하나씩 오픈소스로 풀 거예요. 만드는 법은 유튜브랑 강의에서 다 보여 드려요.<br>
<a href="https://www.youtube.com/@CONNECT-AI-LAB">유튜브</a> · <a href="https://www.aicitybuilders.com/vibecoding">비주얼 바이브코딩</a> · <a href="https://github.com/wonseokjung">다른 오픈소스</a></td>
</tr></table>
