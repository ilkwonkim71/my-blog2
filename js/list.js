// 글 목록 페이지

import { loadIndex, formatDate } from './posts.js';
import { initTheme } from './theme.js';
import { el, renderTags, showStatus, fileProtocolHint, tagHref } from './dom.js';

initTheme();

const titleEl = document.querySelector('[data-page-title]');
const filterEl = document.querySelector('[data-tag-filter]');
const statusEl = document.querySelector('[data-status]');
const listEl = document.querySelector('[data-post-list]');

const activeTag = new URLSearchParams(location.search).get('tag');

try {
  const posts = await loadIndex();
  render(posts);
} catch (error) {
  console.error(error);
  showStatus(statusEl, '글 목록을 불러오지 못했습니다.', { error: true, hint: fileProtocolHint() });
}

function render(posts) {
  renderFilter(posts);

  const visible = activeTag ? posts.filter((post) => post.tags.includes(activeTag)) : posts;

  if (activeTag) {
    titleEl.textContent = `#${activeTag}`;
    document.title = `#${activeTag} | ${document.title}`;
  }

  if (!visible.length) {
    showStatus(statusEl, activeTag ? `"${activeTag}" 태그가 붙은 글이 없습니다.` : '아직 작성된 글이 없습니다.');
    listEl.replaceChildren();
    return;
  }

  statusEl.hidden = true;
  listEl.replaceChildren(...visible.map(renderCard));
}

function renderFilter(posts) {
  const counts = new Map();
  posts.forEach((post) => post.tags.forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1)));
  if (!counts.size) return;

  const tags = [...counts.keys()].sort((a, b) => a.localeCompare(b, 'ko'));
  const items = [
    el('li', {}, el('a', {
      className: 'chip',
      href: 'index.html',
      'aria-current': activeTag ? null : 'page',
      text: '전체',
    })),
    ...tags.map((tag) =>
      el('li', {}, el('a', {
        className: 'chip',
        href: tagHref(tag),
        'aria-current': tag === activeTag ? 'page' : null,
      }, [`#${tag} `, el('span', { className: 'chip-count', text: counts.get(tag) })]))
    ),
  ];

  filterEl.replaceChildren(el('ul', { className: 'chips' }, items));
  filterEl.hidden = false;
}

function renderCard(post) {
  const href = `post.html?slug=${encodeURIComponent(post.slug)}`;
  return el('li', {}, el('article', { className: 'post-card' }, [
    el('h2', { className: 'post-card-title' }, el('a', { href, text: post.title })),
    post.date ? el('time', { className: 'post-card-date', datetime: post.date, text: formatDate(post.date) }) : null,
    post.description ? el('p', { className: 'post-card-desc', text: post.description }) : null,
    renderTags(post.tags),
  ]));
}
