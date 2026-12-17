// 글 상세 페이지

import { loadPost, formatDate } from './posts.js';
import { parseMarkdown } from './markdown.js';
import { initTheme } from './theme.js';
import { el, renderTags, showStatus, fileProtocolHint } from './dom.js';

initTheme();

const statusEl = document.querySelector('[data-status]');
const articleEl = document.querySelector('[data-post]');
const titleEl = document.querySelector('[data-post-title]');
const metaEl = document.querySelector('[data-post-meta]');
const bodyEl = document.querySelector('[data-post-body]');
const siteName = document.querySelector('.site-title')?.textContent.trim() || '';

const slug = new URLSearchParams(location.search).get('slug');

try {
  const post = await loadPost(slug);
  render(post);
} catch (error) {
  console.error(error);
  if (error.code === 'invalid' || error.code === 'not-found') {
    document.title = `글을 찾을 수 없습니다 | ${siteName}`;
    showStatus(statusEl, '글을 찾을 수 없습니다. 주소가 맞는지 확인해 주세요.', { error: true });
  } else {
    showStatus(statusEl, '글을 불러오지 못했습니다.', { error: true, hint: fileProtocolHint() });
  }
}

function render(post) {
  document.title = `${post.title} | ${siteName}`;
  document.querySelector('meta[name="description"]')?.setAttribute('content', post.description);

  titleEl.textContent = post.title;
  metaEl.replaceChildren(
    post.date ? el('time', { datetime: post.date, text: formatDate(post.date) }) : '',
    renderTags(post.tags) || ''
  );
  // innerHTML은 parseMarkdown 결과에만 쓴다 (원문 HTML은 변환기에서 이스케이프됨)
  bodyEl.innerHTML = parseMarkdown(post.body);

  statusEl.hidden = true;
  articleEl.hidden = false;

  // 주소에 #제목 앵커가 있으면 렌더링 후 그 위치로 이동
  if (location.hash) {
    document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
  }
}
