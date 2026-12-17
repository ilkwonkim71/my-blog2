// 글 데이터 불러오기 (목록 페이지와 상세 페이지가 함께 쓴다)

import { parseFrontmatter } from './frontmatter.js';

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class PostError extends Error {
  // code: 'invalid' | 'not-found' | 'network'
  constructor(code, message) {
    super(message);
    this.name = 'PostError';
    this.code = code;
  }
}

export function isValidSlug(slug) {
  return typeof slug === 'string' && SLUG_RE.test(slug);
}

export async function loadPost(slug) {
  if (!isValidSlug(slug)) {
    throw new PostError('invalid', `잘못된 글 주소입니다: ${slug}`);
  }

  let response;
  try {
    response = await fetch(`posts/${slug}.md`, { cache: 'no-cache' });
  } catch (error) {
    throw new PostError('network', `글을 불러오지 못했습니다: ${error.message}`);
  }
  if (response.status === 404) {
    throw new PostError('not-found', `글이 없습니다: ${slug}`);
  }
  if (!response.ok) {
    throw new PostError('network', `글을 불러오지 못했습니다 (HTTP ${response.status})`);
  }

  const { meta, body } = parseFrontmatter(await response.text());
  return {
    slug,
    title: meta.title || slug,
    date: meta.date || '',
    tags: normalizeTags(meta.tags),
    description: meta.description || summarize(body),
    body,
  };
}

export async function loadIndex() {
  let slugs;
  try {
    const response = await fetch('posts/index.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    slugs = await response.json();
  } catch (error) {
    throw new PostError('network', `글 목록을 불러오지 못했습니다: ${error.message}`);
  }
  if (!Array.isArray(slugs)) {
    throw new PostError('network', 'posts/index.json은 파일 이름 배열이어야 합니다.');
  }

  const results = await Promise.allSettled(slugs.map((slug) => loadPost(slug)));
  const posts = [];
  results.forEach((result, idx) => {
    if (result.status === 'fulfilled') {
      posts.push(result.value);
    } else {
      console.warn(`[blog] "${slugs[idx]}" 글을 건너뜁니다:`, result.reason.message);
    }
  });

  // 날짜 최신순, 날짜 없는 글은 뒤로
  return posts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

const dateFormatter = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
});

export function formatDate(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return String(value);
  // 시간대 때문에 날짜가 하루 밀리지 않도록 로컬 날짜로 만든다
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dateFormatter.format(date);
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.map(String).filter(Boolean);
  if (typeof tags === 'string' && tags) return tags.split(',').map((t) => t.trim()).filter(Boolean);
  return [];
}

// description이 없으면 본문 첫 문단에서 요약을 만든다
function summarize(body) {
  const line = body
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !/^(#|```|~~~|>|[-*+] |\d+\. |\||!\[)/.test(l));
  if (!line) return '';
  const plain = line
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '');
  return plain.length > 120 ? `${plain.slice(0, 120)}…` : plain;
}
