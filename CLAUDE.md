# CLAUDE.md

이 파일은 이 저장소에서 작업하는 Claude Code에게 프로젝트 맥락과 규칙을 알려준다.

## 프로젝트 개요

`posts/` 폴더의 마크다운(`.md`) 파일을 읽어 블로그 웹사이트로 보여주는 정적 사이트.
브라우저에서 마크다운을 불러와 HTML로 변환해 렌더링한다. 서버 측 코드나 빌드 단계는 없다.

## 기술 원칙

- **순수 HTML, CSS, JavaScript만 사용한다.** React, Vue, Svelte 같은 프레임워크, Tailwind나 Bootstrap 같은 CSS 프레임워크, jQuery를 쓰지 않는다.
- **빌드 도구 없음.** npm, 번들러, 트랜스파일러 없이 파일을 그대로 브라우저에서 연다.
- **외부 의존성 없음.** 마크다운 파서도 직접 구현한다(`js/markdown.js`). 외부 라이브러리를 추가해야 할 것 같으면 먼저 사용자에게 묻는다.
- 최신 브라우저 기준의 표준 문법을 쓴다: ES 모듈(`<script type="module">`), `fetch`, `async/await`, CSS 변수, Flexbox/Grid.

## 디렉터리 구조

```
my-blog2/
├── index.html          # 글 목록 페이지
├── post.html           # 글 상세 페이지 (post.html?slug=파일이름)
├── css/
│   └── style.css       # 전체 스타일 (라이트/다크 테마 변수 포함)
├── js/
│   ├── markdown.js     # 마크다운 → HTML 변환기 (순수 함수)
│   ├── frontmatter.js  # 글 상단 메타데이터 파싱
│   ├── posts.js        # 글 불러오기, slug 검증, 날짜 포맷 (목록/상세 공용)
│   ├── dom.js          # DOM 생성 도우미, 태그/상태 메시지 렌더링
│   ├── theme.js        # 다크 모드 토글
│   ├── list.js         # 목록 페이지 로직 (태그 필터 ?tag=)
│   └── post.js         # 상세 페이지 로직
└── posts/
    ├── index.json      # 글 목록 (파일 이름 배열)
    ├── images/         # 글에서 쓰는 이미지 (경로: posts/images/파일명)
    └── *.md            # 블로그 글
```

구조를 바꿀 때는 이 섹션도 함께 고친다.

## 글 작성 형식

각 글은 `posts/` 안의 마크다운 파일이며, 맨 위에 frontmatter를 둔다.

```markdown
---
title: 글 제목
date: 2026-12-17
tags: [javascript, css]
description: 목록에 보일 한 줄 요약
---

본문 내용...
```

- 파일 이름(확장자 제외)이 slug가 된다. 영문 소문자와 하이픈만 쓴다. 예: `my-first-post.md`
- 브라우저는 폴더 목록을 읽을 수 없으므로, 새 글을 추가하면 `posts/index.json`에 파일 이름을 반드시 추가한다.
- 목록은 `date` 기준 최신순으로 정렬한다.

## 마크다운 변환기 (`js/markdown.js`)

지원해야 하는 문법:

- 제목(`#` ~ `######`), 문단, 줄바꿈
- 굵게, 기울임, 취소선, 인라인 코드
- 링크, 이미지
- 순서 있는/없는 목록(중첩 포함)
- 인용문(`>`)
- 코드 블록(```` ``` ```` + 언어 이름 → `class="language-xxx"`)
- 수평선(`---`)
- 표(GFM 스타일)

규칙:

- **보안:** 변환 전에 원문의 `<`, `>`, `&`, `"`를 이스케이프한다. 코드 블록 안의 내용은 반드시 이스케이프한다. 링크의 `javascript:` URL은 막는다.
- 변환 함수는 순수 함수로 유지한다: `parseMarkdown(text) → htmlString`. DOM에 접근하지 않는다.
- 제목에는 자동으로 `id`를 붙여 목차와 앵커 링크에 쓸 수 있게 한다.

## 디자인 지침

### 읽기 좋은 본문

- 본문 폭은 최대 약 `70ch`(680~720px)로 제한하고 가운데 정렬한다.
- 본문 글자 크기 17~18px, 줄 간격 1.7~1.8.
- 글꼴은 시스템 폰트 스택을 쓴다. 한글이 잘 보이도록 `Pretendard`, `Apple SD Gothic Neo`, `Malgun Gothic`을 포함한다. 코드는 고정폭 폰트 스택.
- 장식은 최소화한다. 여백, 글자 크기, 굵기로 위계를 만든다.
- 코드 블록은 가로 스크롤(`overflow-x: auto`)을 허용하고 줄바꿈으로 깨지지 않게 한다.

### 다크 모드

- 색상은 모두 `:root`의 CSS 변수로 정의하고, `[data-theme="dark"]`에서 값을 덮어쓴다. 컴포넌트에 색상 값을 직접 쓰지 않는다.
- 처음 방문하면 `prefers-color-scheme`을 따른다. 사용자가 토글로 고르면 `localStorage`에 저장하고 그 값을 우선한다.
- 페이지가 그려지기 전에 테마를 적용해 깜빡임을 막는다: `<head>` 안에 테마를 설정하는 짧은 인라인 스크립트를 둔다.
- 다크 모드 배경은 순수 검정 대신 어두운 회색(예: `#121212` 근처)을 쓰고, 본문 글자는 순수 흰색보다 약간 낮은 밝기로 한다.
- 두 테마 모두 본문 텍스트 대비를 WCAG AA(4.5:1) 이상으로 맞춘다.

### 반응형 / 모바일

- 모바일 우선으로 작성하고 `min-width` 미디어 쿼리로 넓혀 간다.
- 모든 HTML에 `<meta name="viewport" content="width=device-width, initial-scale=1">`를 넣는다.
- 작은 화면에서 좌우 여백은 16~20px. 이미지와 표는 화면 밖으로 넘치지 않게 한다(`max-width: 100%`, 표는 가로 스크롤 래퍼).
- 버튼과 링크 같은 터치 대상은 최소 44×44px.

### 접근성

- 의미에 맞는 태그를 쓴다: `<header>`, `<nav>`, `<main>`, `<article>`, `<time>`, `<footer>`.
- 테마 토글 버튼에는 `aria-label`을 붙이고 현재 상태를 알린다.
- 키보드 포커스 표시(`:focus-visible`)를 없애지 않는다.
- `prefers-reduced-motion`이면 전환 애니메이션을 끈다.

## 코드 스타일

- JavaScript: ES 모듈, `const`/`let`(`var` 금지), 세미콜론 사용, 들여쓰기 2칸, 함수와 변수 이름은 camelCase.
- 사용자 콘텐츠를 DOM에 넣을 때 `innerHTML`은 `parseMarkdown`의 결과에만 쓰고, 제목이나 태그 같은 일반 텍스트는 `textContent`로 넣는다.
- CSS: 클래스 이름은 kebab-case. 선택자 중첩을 얕게 유지한다. `!important`는 쓰지 않는다.
- HTML: `lang="ko"`, UTF-8.
- 주석과 UI 문구는 한국어로 쓴다.
- 오류 처리: 글을 불러오지 못하면 빈 화면 대신 사용자에게 안내 메시지를 보여준다.

## 로컬 실행

`fetch`로 마크다운을 읽기 때문에 `file://`로 열면 동작하지 않는다. 로컬 웹 서버로 연다:

```powershell
# Python이 있으면
python -m http.server 8000
# 또는 Node가 있으면
npx serve .
```

그 뒤 브라우저에서 `http://localhost:8000`을 연다. VS Code의 Live Server 확장도 쓸 수 있다.

## 배포 (GitHub Pages)

- 저장소: https://github.com/ilkwonkim71/my-blog2
- 사이트: https://ilkwonkim71.github.io/my-blog2/
- `main` 브랜치 루트(`/`)를 그대로 배포한다. `main`에 push하면 1~2분 뒤 자동으로 반영된다.
- **`.nojekyll` 파일을 지우지 않는다.** 없으면 GitHub Pages가 Jekyll로 `posts/*.md`를 HTML로 바꿔 버려 원본 마크다운을 불러올 수 없다.
- 사이트가 `/my-blog2/` 하위 경로에서 열리므로 모든 경로는 상대 경로로 쓴다(`/css/...`처럼 `/`로 시작하지 않는다).
## 확인 방법

변경 후에는 다음을 확인한다:

1. 목록 페이지와 상세 페이지가 오류 없이 열리는지(브라우저 콘솔 확인)
2. 라이트/다크 전환이 되고, 새로고침 후에도 유지되는지
3. 모바일 폭(약 375px)에서 가로 스크롤 없이 보이는지
4. 마크다운 문법별 렌더링이 맞는지 (예시 글 `posts/markdown-guide.md`로 확인)
