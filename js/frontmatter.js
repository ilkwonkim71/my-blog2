// 글 맨 위의 frontmatter(--- 사이의 메타데이터)를 파싱한다.
// 지원 형식: "key: value", "key: [a, b, c]", 따옴표로 감싼 값

const FRONTMATTER_RE = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export function parseFrontmatter(text) {
  const source = String(text ?? '');
  const match = source.match(FRONTMATTER_RE);
  if (!match) {
    return { meta: {}, body: source.replace(/^﻿/, '') };
  }

  const meta = {};
  for (const line of match[1].split(/\r?\n/)) {
    const pair = line.match(/^([\w-]+)[ \t]*:[ \t]*(.*)$/);
    if (pair) {
      meta[pair[1]] = parseValue(pair[2].trim());
    }
  }

  return { meta, body: source.slice(match[0].length) };
}

function parseValue(raw) {
  if (raw.startsWith('[') && raw.endsWith(']')) {
    return raw
      .slice(1, -1)
      .split(',')
      .map((item) => unquote(item.trim()))
      .filter(Boolean);
  }
  return unquote(raw);
}

function unquote(value) {
  const quoted = value.match(/^(['"])(.*)\1$/);
  return quoted ? quoted[2] : value;
}
