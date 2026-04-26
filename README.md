# 테트리스

순수 HTML5 + CSS3 + JavaScript(ES Modules)로 구현한 웹 기반 테트리스 게임입니다.

## 플레이

**[▶ 온라인으로 바로 플레이하기](https://github.com/jihoony001/tetris)**

로컬 실행:
```bash
python3 -m http.server 8000
# → http://localhost:8000
```

> ES Modules 사용으로 로컬 HTTP 서버가 필요합니다 (더블클릭 실행 불가).

## 기능

- 7종 테트로미노 (I, O, T, S, Z, J, L)
- 고스트 블록 — 블록이 떨어질 위치 미리 표시
- 홀드 — 현재 블록 보관 후 나중에 사용
- 다음 블록 미리보기
- 스코어 시스템 (라인 클리어 × 레벨 배율)
- 레벨업 — 10줄 클리어마다 레벨 상승, 낙하 속도 증가
- 최고점수 저장 (localStorage)
- 효과음 (Web Audio API)
- 모바일 터치 지원

## 조작법

### 키보드

| 키 | 동작 |
|----|------|
| `←` `→` | 좌우 이동 |
| `↑` / `Z` | 회전 |
| `↓` | 소프트 드롭 |
| `Space` | 하드 드롭 |
| `C` | 홀드 |
| `P` | 일시정지 |

### 모바일 터치

| 제스처 | 동작 |
|--------|------|
| 스와이프 좌/우 | 이동 |
| 탭 | 회전 |
| 더블탭 | 하드 드롭 |
| 스와이프 아래 | 소프트 드롭 |
| 스와이프 위 | 홀드 |

## 점수 계산

| 클리어 줄 수 | 점수 |
|-------------|------|
| 1줄 | 100 × 레벨 |
| 2줄 | 300 × 레벨 |
| 3줄 | 500 × 레벨 |
| 4줄 (테트리스) | 800 × 레벨 |
| 소프트 드롭 | 1점 / 칸 |
| 하드 드롭 | 2점 / 칸 |

## 파일 구조

```
tetris/
├── index.html
├── vercel.json
├── css/
│   └── style.css
└── js/
    ├── main.js      # 게임 루프, 입력 처리
    ├── board.js     # 보드 상태, 충돌 감지, 라인 클리어
    ├── piece.js     # 테트로미노 정의, 회전, 고스트 블록
    ├── score.js     # 점수, 레벨, localStorage
    └── audio.js     # Web Audio API 효과음
```

## 기술 스택

- HTML5 Canvas
- CSS3 (Flexbox, 반응형)
- JavaScript ES Modules (빌드 도구 없음)
- Web Audio API
- localStorage
