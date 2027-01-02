# History of AI

주판과 해석기관에서 트랜스포머와 AI 에이전트까지, 인공지능으로 이어지는 기술 226가지를 시대순 표와 갈래별 목록으로 보는 페이지입니다. 그 가운데 69가지는 화면에서 직접 누르고 끌며 해 볼 수 있습니다.

- 주소: https://emelmusekor.github.io/histroyofAI/

## 파일

| 파일 | 내용 |
|---|---|
| `index.html` | 첫 화면. 갈래 목록과 시대순 표 |
| `category.html` | 한 갈래의 기술 목록 |
| `node.html` | 기술 하나의 설명과 실험 |
| `style.css` | 세 화면이 함께 쓰는 모양 |
| `common.js` | 갈래 이름, 시대 나누기, 기술 이름 |
| `data.js` | 기술 226가지의 이름, 시기, 설명 |
| `simulations/loader.js` | 실험이 있는 기술의 번호와 그 실험이 든 파일 |
| `simulations/kit.js` | 실험이 함께 쓰는 그림, 단추, 막대 |
| `simulations/sims-*.js` | 갈래별 실험. `sims-cd.js`에는 C와 D 갈래가 들어 있습니다 |

## 고치기

`index.html`을 브라우저에서 열면 바로 실행됩니다. main 브랜치에 올리면 위 주소에 반영됩니다.

- 설명은 `data.js`에서 고칩니다.
- 실험을 더할 때는 갈래에 맞는 `sims-*.js`에 `SIM_MAP[번호]`를 쓰고 `loader.js`의 `SIM_FILES`에 번호를 적습니다. 첫 화면과 갈래 화면의 구멍 표시와 개수는 이 목록을 보고 바뀝니다.
- js나 css를 고치면 html 세 파일과 `loader.js`에 적힌 `?v=` 뒤의 글자를 함께 바꿉니다.
