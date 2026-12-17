// DOM 생성 도우미. 텍스트는 항상 textContent로 넣는다.

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'text') node.textContent = value;
    else if (key === 'className') node.className = value;
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function tagHref(tag) {
  return `index.html?tag=${encodeURIComponent(tag)}`;
}

export function renderTags(tags) {
  if (!tags.length) return null;
  return el(
    'ul',
    { className: 'tags', 'aria-label': '태그' },
    tags.map((tag) => el('li', {}, el('a', { className: 'tag', href: tagHref(tag), text: `#${tag}` })))
  );
}

// 상태/오류 메시지 표시
export function showStatus(container, message, { error = false, hint = '' } = {}) {
  container.replaceChildren(el('p', { text: message }));
  if (hint) container.append(el('p', { className: 'status-hint', text: hint }));
  container.classList.toggle('is-error', error);
  container.hidden = false;
}

export function fileProtocolHint() {
  return location.protocol === 'file:'
    ? '파일을 직접 열면 글을 불러올 수 없습니다. 프로젝트 폴더에서 "python -m http.server 8000"을 실행한 뒤 http://localhost:8000 으로 접속해 주세요.'
    : '';
}
