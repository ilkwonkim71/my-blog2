---
title: 오늘 배운 것
date: 2026-12-17
tags: [html, css, javascript, 회고]
description: 클로드 코드로 블로그를 만들면서 HTML, CSS, JavaScript가 각각 무슨 일을 하는지 정리했습니다.
---

오늘은 클로드 코드와 함께 이 블로그를 만들었습니다. 프레임워크 없이 HTML, CSS, JavaScript만 썼더니
세 가지가 각자 어떤 일을 맡는지 또렷하게 보였습니다. 잊기 전에 정리해 둡니다.

## 한 줄 요약

| 기술 | 역할 | 집에 비유하면 |
|:-----|:-----|:-------------|
| HTML | 내용과 구조 | 뼈대와 방 배치 |
| CSS | 모양과 배치 | 벽지, 조명, 가구 |
| JavaScript | 동작 | 전기와 스위치 |

## HTML: 무엇이 있는지 적는다

HTML은 페이지에 **무엇이 있는지**를 적습니다. 머리글, 본문, 바닥글처럼 각 부분이 무슨 의미인지 태그로 표시합니다.

```html
<header>블로그 이름과 다크 모드 버튼</header>
<main>글 목록이나 본문</main>
<footer>저작권 표시</footer>
```

배운 점:

- `<div>`만 쓰기보다 `<header>`, `<main>`, `<article>`처럼 **의미 있는 태그**를 쓰면 화면 낭독기와 검색 엔진이 페이지를 더 잘 이해합니다.
- `<meta name="viewport" ...>` 한 줄이 없으면 휴대폰에서 페이지가 아주 작게 보입니다.

## CSS: 어떻게 보일지 정한다

CSS는 같은 내용을 **어떻게 보여줄지** 정합니다. 글자 크기, 색, 여백, 화면 폭에 따른 배치가 모두 CSS의 일입니다.

```css
:root {
  --bg: #ffffff;
  --text: #1f2328;
}

[data-theme="dark"] {
  --bg: #121212;
  --text: #e4e4e4;
}
```

배운 점:

- 색을 **CSS 변수**로 모아 두니 다크 모드는 변수 값만 바꾸면 끝났습니다.
- 본문 폭을 `70ch` 정도로 제한하면 한 줄이 너무 길지 않아 읽기 편합니다.
- 작은 화면 기준으로 먼저 만들고, `@media (min-width: 768px)`로 넓은 화면에 맞춰 키워 가는 방식(모바일 우선)이 깔끔했습니다.
- `word-break: keep-all`을 쓰면 한글이 단어 중간에서 끊기지 않습니다.

## JavaScript: 움직이게 만든다

JavaScript는 페이지가 **무언가를 하게** 만듭니다. 이 블로그에서는 마크다운 파일을 불러와 HTML로 바꾸고, 다크 모드 버튼을 누르면 테마를 바꿉니다.

```javascript
const response = await fetch('posts/today-i-learned.md');
const text = await response.text();
bodyEl.innerHTML = parseMarkdown(text);
```

배운 점:

- `fetch`로 파일을 읽기 때문에 HTML 파일을 더블클릭해서 열면 동작하지 않습니다. `python -m http.server` 같은 **로컬 웹 서버**가 필요합니다.
- 사용자가 고른 테마는 `localStorage`에 저장해 두면 새로고침해도 유지됩니다.
- 글 내용을 그대로 `innerHTML`에 넣으면 위험합니다. `<script>` 같은 태그가 실행될 수 있어서, 변환하기 전에 꼭 **이스케이프**해야 합니다.

## 세 가지가 함께 일하는 순서

1. **HTML**이 빈 틀을 먼저 보여줍니다. ("글을 불러오는 중…")
2. **CSS**가 그 틀을 읽기 좋게 꾸밉니다.
3. **JavaScript**가 마크다운을 불러와 틀 안을 채웁니다.

> 구조는 HTML, 모양은 CSS, 동작은 JavaScript.
> 셋을 섞지 않고 나눠 두면 고치기도 쉽다.

## 다음에 해 보고 싶은 것

- [ ] 코드 블록에 색 입히기 (문법 강조)
- [ ] 글 안의 제목으로 목차 만들기
- [ ] 글 검색 기능
