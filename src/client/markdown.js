// Renders the Markdown that release notes use. Everything else stays plain, escaped text.

import { html, raw } from './html.js';

// Pictures become links, because the site loads nothing from other servers.
const tokens =
  /`([^`]+)`|\*\*(.+?)\*\*|(?<![\w*])\*([^*\s][^*]*)\*(?!\w)|!?\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|(https:\/\/[^\s<>)]*[^\s<>).,;:!?])/g;

function inline(text) {
  const out = [];
  let end = 0;
  for (const match of text.matchAll(tokens)) {
    const [all, code, strong, emphasis, label, href, url] = match;
    out.push(text.slice(end, match.index));
    end = match.index + all.length;
    if (code) out.push(html`<code>${code}</code>`);
    else if (strong) out.push(html`<strong>${inline(strong)}</strong>`);
    else if (emphasis) out.push(html`<em>${inline(emphasis)}</em>`);
    else out.push(html`<a href="${href ?? url}">${label ? inline(label) : url}</a>`);
  }
  out.push(text.slice(end));
  return out;
}

const heading = /^(#{1,6})\s+(.+?)\s*#*$/;
const item = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;
const fence = /^\s*```/;
const quote = /^\s*>\s?/;
const row = /^\s*\|(.*)\|\s*$/;
const rule = /^\s*([-*_])(\s*\1){2,}\s*$/;
const comparison = /^\*\*Full changelog/i;

const depth = (line) => heading.exec(line)?.[1].length ?? Infinity;

/** Headings start at h3, whatever level the source starts with. */
export function markdown(source) {
  const text = source.replace(/<!--[\s\S]*?-->/g, '');
  const depths = text.replace(/^\s*```[\s\S]*?^\s*```/gm, '').split('\n').map(depth);
  return blocks(text.split('\n'), 3 - Math.min(...depths, 6));
}

function blocks(lines, shift) {
  const out = [];
  let i = 0;
  /** Takes lines as long as they pass a test, with whole code blocks, and returns them. */
  const take = (test) => {
    const start = i;
    for (let inCode = false; i < lines.length && (inCode || test(lines[i])); i += 1) {
      if (fence.test(lines[i])) inCode = !inCode;
    }
    return lines.slice(start, i);
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
    } else if (fence.test(line)) {
      i += 1;
      out.push(html`<pre><code>${take((text) => !fence.test(text)).join('\n')}</code></pre>`);
      i += 1;
    } else if (heading.test(line)) {
      const [, { length }, text] = heading.exec(line);
      const tag = raw(`h${Math.min(6, length + shift)}`);
      const title = html`<${tag}>${inline(text)}</${tag}>`;
      i += 1;
      // A section about security stands out. It ends at the next heading of its level, or at the
      // link to all changes that GitHub and the launcher's release workflow add to the notes.
      if (!/\bsecurity\b/i.test(text)) out.push(title);
      else out.push(html`<div class="notice">${title}${blocks(take((next) => depth(next) > length && !comparison.test(next)), shift)}</div>`);
    } else if (rule.test(line)) {
      out.push(html`<hr>`);
      i += 1;
    } else if (item.test(line)) {
      const belongs = (text = '') => item.test(text) || /^\s+\S/.test(text);
      out.push(list(take((text) => belongs(text) || (!text.trim() && belongs(lines[i + 1]))), shift));
    } else if (quote.test(line)) {
      out.push(quotation(take((text) => quote.test(text)).map((text) => text.replace(quote, '')), shift));
    } else if (row.test(line) && /^[\s|:-]+$/.test(lines[i + 1])) {
      out.push(table(take((text) => row.test(text))));
    } else {
      const first = i;
      const text = take((next) => i === first || (next.trim() && ![heading, rule, item, fence, quote].some((block) => block.test(next))));
      out.push(html`<p>${inline(text.join(' '))}</p>`);
    }
  }
  return out;
}

/** Lines indented below an item belong to it, including lists and code blocks. */
function list(lines, shift) {
  const [, indent, marker] = item.exec(lines[0]);
  const items = [];
  for (const line of lines) {
    const match = item.exec(line);
    if (match && match[1].length <= indent.length) items.push([match[3]]);
    else items.at(-1).push(line.replace(/^\s{1,4}/, ''));
  }
  const tag = raw(/\d/.test(marker) ? 'ol' : 'ul');
  const entries = items.map((content) => {
    const nested = content.concat('').findIndex((line) => !line.trim() || item.test(line) || fence.test(line));
    return html`<li>${inline(content.slice(0, nested).join(' '))}${blocks(content.slice(nested), shift)}</li>`;
  });
  return html`<${tag}>${entries}</${tag}>`;
}

/** GitHub turns a quote that starts with a word such as [!WARNING] into a notice. */
function quotation(lines, shift) {
  const [, kind] = /^\[!(\w+)\]\s*$/.exec(lines[0]) ?? [];
  if (!kind) return html`<blockquote>${blocks(lines, shift)}</blockquote>`;
  return html`<div class="notice"><p><strong>${kind[0].toUpperCase()}${kind.slice(1).toLowerCase()}</strong></p>${blocks(lines.slice(1), shift)}</div>`;
}

function table(lines) {
  const cells = (tag, line) => html`<tr>${row.exec(line)[1].split(/(?<!\\)\|/).map((cell) => html`<${tag}>${inline(cell.trim().replaceAll('\\|', '|'))}</${tag}>`)}</tr>`;
  const [head, , ...body] = lines;
  return html`<div class="table"><table><thead>${cells(raw('th'), head)}</thead><tbody>${body.map((line) => cells(raw('td'), line))}</tbody></table></div>`;
}
