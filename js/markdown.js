// 마크다운 → HTML 변환기
// parseMarkdown(text)는 순수 함수다. DOM에 접근하지 않는다.
// 처리 순서: 블록 단위(제목, 목록, 코드 블록 등)로 나눈 뒤, 각 블록 안의 인라인 문법을 변환한다.

const FENCE_RE = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`]*)/;
const HEADING_RE = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR_RE = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const QUOTE_RE = /^ {0,3}>/;
const LIST_RE = /^( *)([-*+]|\d{1,9}[.)])[ \t]+(.*)$/;
const TABLE_SEP_RE = /^ *\|? *:?-+:? *(?:\| *:?-+:? *)*\|? *$/;
const TOKEN_RE = /\u0000(\d+)\u0000/g;

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function parseMarkdown(src) {
  const text = String(src ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/\u0000/g, '')
    .replace(/\t/g, '    ');
  const ctx = { ids: new Map() };
  return parseBlocks(text.split('\n'), ctx);
}

// ---------- 블록 ----------

function parseBlocks(lines, ctx, opts = {}) {
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (isBlank(line)) {
      i++;
      continue;
    }

    // 코드 블록
    const fence = line.match(FENCE_RE);
    if (fence) {
      const marker = fence[1];
      const lang = fence[2];
      const buf = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith(marker)) {
        buf.push(lines[i]);
        i++;
      }
      i++; // 닫는 펜스 건너뛰기
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(buf.join('\n'))}</code></pre>`);
      continue;
    }

    // 제목
    const heading = line.match(HEADING_RE);
    if (heading) {
      const level = heading[1].length;
      const content = heading[2] || '';
      const id = makeId(content, ctx);
      out.push(`<h${level} id="${escapeHtml(id)}">${parseInline(content)}</h${level}>`);
      i++;
      continue;
    }

    // 수평선 (목록보다 먼저 검사: "* * *"는 목록이 아니다)
    if (HR_RE.test(line)) {
      out.push('<hr>');
      i++;
      continue;
    }

    // 인용문
    if (QUOTE_RE.test(line)) {
      const buf = [];
      while (i < lines.length) {
        const l = lines[i];
        if (QUOTE_RE.test(l)) {
          buf.push(l.replace(/^ {0,3}> ?/, ''));
        } else if (!isBlank(l) && !isBlockStart(l) && buf.length && !isBlank(buf[buf.length - 1])) {
          buf.push(l); // 느슨한 이어쓰기
        } else {
          break;
        }
        i++;
      }
      out.push(`<blockquote>\n${parseBlocks(buf, ctx)}\n</blockquote>`);
      continue;
    }

    // 표
    if (isTableStart(lines, i)) {
      const result = parseTable(lines, i);
      out.push(result.html);
      i = result.next;
      continue;
    }

    // 목록
    if (LIST_RE.test(line)) {
      const result = parseList(lines, i, ctx);
      out.push(result.html);
      i = result.next;
      continue;
    }

    // 문단
    const buf = [line];
    i++;
    while (
      i < lines.length &&
      !isBlank(lines[i]) &&
      !interruptsParagraph(lines[i]) &&
      !isTableStart(lines, i)
    ) {
      buf.push(lines[i]);
      i++;
    }
    const inline = parseParagraph(buf);
    out.push(opts.tight ? inline : `<p>${inline}</p>`);
  }

  return out.join('\n');
}

function parseParagraph(lines) {
  // 줄 끝의 공백 두 칸 이상 또는 역슬래시는 줄바꿈(<br>)
  const last = lines.length - 1;
  const joined = lines
    .map((l, idx) => {
      const trimmed = l.replace(/^\s+/, '');
      if (idx < last && /( {2,}|\\)$/.test(trimmed)) {
        return trimmed.replace(/( {2,}|\\)$/, '') + '\u0001';
      }
      return trimmed.replace(/\s+$/, '');
    })
    .join('\n');
  return parseInline(joined).replace(/\u0001/g, '<br>');
}

function parseList(lines, start, ctx) {
  const first = lines[start].match(LIST_RE);
  const baseIndent = first[1].length;
  const ordered = /^\d/.test(first[2]);
  const isSibling = (m) =>
    m &&
    m[1].length >= baseIndent &&
    m[1].length < baseIndent + 2 &&
    /^\d/.test(m[2]) === ordered;

  const items = [];
  let loose = false;
  let i = start;

  while (i < lines.length) {
    const m = lines[i].match(LIST_RE);
    if (!isSibling(m)) break;

    const contentIndent = m[1].length + m[2].length + 1;
    const itemLines = [m[3]];
    i++;

    while (i < lines.length) {
      const line = lines[i];

      if (isBlank(line)) {
        let j = i + 1;
        while (j < lines.length && isBlank(lines[j])) j++;
        if (j >= lines.length) {
          i = j;
          break;
        }
        const next = lines[j];
        if (indentOf(next) >= baseIndent + 2) {
          // 빈 줄 뒤에도 같은 항목이 이어진다
          for (let k = i; k < j; k++) itemLines.push('');
          loose = true;
          i = j;
          continue;
        }
        if (isSibling(next.match(LIST_RE))) {
          loose = true;
          i = j;
        }
        break; // 다음 항목이거나 목록 끝
      }

      const indent = indentOf(line);
      if (indent >= baseIndent + 2) {
        itemLines.push(line.slice(Math.min(indent, contentIndent)));
        i++;
        continue;
      }
      if (isBlockStart(line)) break;
      itemLines.push(line.trim()); // 느슨한 이어쓰기
      i++;
    }

    items.push(itemLines);
  }

  let hasTask = false;
  const lis = items.map((itemLines) => {
    let attrs = '';
    let prefix = '';
    const task = itemLines[0].match(/^\[([ xX])\][ \t]+(.*)$/);
    if (task) {
      hasTask = true;
      itemLines = [task[2], ...itemLines.slice(1)];
      attrs = ' class="task-list-item"';
      prefix = `<input type="checkbox" disabled${task[1] === ' ' ? '' : ' checked'}> `;
    }
    return `<li${attrs}>${prefix}${parseBlocks(itemLines, ctx, { tight: !loose })}</li>`;
  });

  const tag = ordered ? 'ol' : 'ul';
  const startNum = ordered ? parseInt(first[2], 10) : 1;
  const startAttr = ordered && startNum !== 1 ? ` start="${startNum}"` : '';
  const classAttr = hasTask ? ' class="contains-task-list"' : '';
  return {
    html: `<${tag}${startAttr}${classAttr}>\n${lis.join('\n')}\n</${tag}>`,
    next: i,
  };
}

function isTableStart(lines, i) {
  if (i + 1 >= lines.length) return false;
  const head = lines[i];
  const sep = lines[i + 1];
  return (
    head.includes('|') &&
    sep.includes('|') &&
    TABLE_SEP_RE.test(sep) &&
    splitRow(head).length === splitRow(sep).length
  );
}

function parseTable(lines, start) {
  const headers = splitRow(lines[start]);
  const aligns = splitRow(lines[start + 1]).map((cell) => {
    const left = cell.startsWith(':');
    const right = cell.endsWith(':');
    if (left && right) return 'center';
    if (right) return 'right';
    if (left) return 'left';
    return '';
  });
  const alignAttr = (idx) => (aligns[idx] ? ` style="text-align: ${aligns[idx]}"` : '');

  let i = start + 2;
  const rows = [];
  while (i < lines.length && !isBlank(lines[i]) && lines[i].includes('|')) {
    rows.push(splitRow(lines[i]));
    i++;
  }

  const thead = headers.map((h, idx) => `<th${alignAttr(idx)}>${parseInline(h)}</th>`).join('');
  const tbody = rows
    .map((row) => {
      const cells = headers.map((_, idx) => `<td${alignAttr(idx)}>${parseInline(row[idx] ?? '')}</td>`);
      return `<tr>${cells.join('')}</tr>`;
    })
    .join('\n');

  return {
    html: `<div class="table-wrap"><table>\n<thead><tr>${thead}</tr></thead>\n<tbody>\n${tbody}\n</tbody>\n</table></div>`,
    next: i,
  };
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((cell) => cell.trim().replace(/\\\|/g, '|'));
}

function isBlank(line) {
  return /^\s*$/.test(line);
}

function indentOf(line) {
  return line.match(/^ */)[0].length;
}

function isBlockStart(line) {
  return (
    FENCE_RE.test(line) ||
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    QUOTE_RE.test(line) ||
    LIST_RE.test(line)
  );
}

function interruptsParagraph(line) {
  if (FENCE_RE.test(line) || HEADING_RE.test(line) || HR_RE.test(line) || QUOTE_RE.test(line)) {
    return true;
  }
  // 번호 목록은 1번으로 시작할 때만 문단을 끊는다 (예: "2026. 12월"이 목록이 되지 않도록)
  const m = line.match(LIST_RE);
  return Boolean(m && (!/^\d/.test(m[2]) || parseInt(m[2], 10) === 1));
}

function makeId(text, ctx) {
  let base = text
    .toLowerCase()
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
  if (!base) base = 'section';
  const count = ctx.ids.get(base) || 0;
  ctx.ids.set(base, count + 1);
  return count ? `${base}-${count + 1}` : base;
}

// ---------- 인라인 ----------

function parseInline(src) {
  const tokens = [];
  const stash = (html) => `\u0000${tokens.push(html) - 1}\u0000`;
  let s = src;

  // 1. 인라인 코드: 내용은 그대로 이스케이프만 하고 다른 문법을 적용하지 않는다
  s = s.replace(/(`+)([^\n]+?)\1(?!`)/g, (_, ticks, code) => {
    const body = /^ .* $/.test(code) ? code.slice(1, -1) : code;
    return stash(`<code>${escapeHtml(body)}</code>`);
  });

  // 2. 역슬래시 이스케이프: \* 같은 문자를 글자 그대로 보여준다
  s = s.replace(/\\([\\`*_{}\[\]()#+\-.!~|<>"])/g, (_, ch) => stash(escapeHtml(ch)));

  // 3. 자동 링크 <https://...>
  s = s.replace(/<(https?:\/\/[^\s<>]+)>/g, (_, url) => {
    const safe = escapeHtml(url);
    return stash(makeLink(safeUrl(safe, false), safe, ''));
  });

  // 4. 나머지 원문은 모두 이스케이프 (원문의 HTML 태그는 실행되지 않고 글자로 보인다)
  s = escapeHtml(s);

  // 5. 이미지
  s = s.replace(
    /!\[([^\]]*)\]\(\s*((?:[^()\s]|\([^()\s]*\))+)(?:\s+&quot;([^\n]*?)&quot;)?\s*\)/g,
    (_, alt, url, title) => {
      const cleanAlt = alt.replace(TOKEN_RE, (m, n) => stripTags(tokens[Number(n)]));
      const titleAttr = title ? ` title="${title}"` : '';
      return stash(`<img src="${safeUrl(url, true)}" alt="${cleanAlt}"${titleAttr} loading="lazy">`);
    }
  );

  // 6. 링크
  s = s.replace(
    /\[([^\]]+)\]\(\s*((?:[^()\s]|\([^()\s]*\))+)(?:\s+&quot;([^\n]*?)&quot;)?\s*\)/g,
    (_, label, url, title) => stash(makeLink(safeUrl(url, false), applyEmphasis(label), title))
  );

  // 7. 강조
  s = applyEmphasis(s);

  // 8. 자리표시자 복원 (링크 안의 코드처럼 중첩될 수 있어 반복)
  for (let guard = 0; guard < 10 && /\u0000\d+\u0000/.test(s); guard++) {
    s = s.replace(TOKEN_RE, (_, n) => tokens[Number(n)]);
  }
  return s;
}

function applyEmphasis(s) {
  // 밑줄(_)은 영문/숫자 사이에서는 강조로 보지 않는다 (예: snake_case_name).
  return s
    .replace(/\*\*\*(?=\S)([\s\S]*?\S)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^A-Za-z0-9])__(?=\S)([\s\S]*?\S)__(?![A-Za-z0-9])/g, '$1<strong>$2</strong>')
    .replace(/\*(?=\S)([\s\S]*?\S)\*/g, '<em>$1</em>')
    .replace(/(^|[^A-Za-z0-9])_(?=\S)([\s\S]*?\S)_(?![A-Za-z0-9])/g, '$1<em>$2</em>')
    .replace(/~~(?=\S)([\s\S]*?\S)~~/g, '<del>$1</del>');
}

function makeLink(href, label, title) {
  const titleAttr = title ? ` title="${title}"` : '';
  const external = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<a href="${href}"${titleAttr}${external}>${label}</a>`;
}

// url은 이미 이스케이프된 문자열이다. 위험한 스킴은 '#'으로 바꾼다.
function safeUrl(url, isImage) {
  const normalized = url.replace(/[\s\u0000-\u001f]/g, '').toLowerCase();
  if (/^(javascript|vbscript):/.test(normalized)) return '#';
  if (normalized.startsWith('data:')) {
    const allowed = isImage && /^data:image\/(png|gif|jpe?g|webp|avif);/.test(normalized);
    return allowed ? url : '#';
  }
  return url;
}

function stripTags(html) {
  return html.replace(/<[^>]*>/g, '');
}
