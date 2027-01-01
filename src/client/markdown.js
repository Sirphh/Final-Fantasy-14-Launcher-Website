// Renders the Markdown that release notes use. Everything else stays plain, escaped text.

import { html, raw } from './html.js';

const tokens =
  /`([^`]+)`|\*\*(.+?)\*\*|(?<![\w*])\*([^*\s][^*]*)\*(?!\w)|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|(https:\/\/[^\s<>)]*[^\s<>).,;:!?])/g;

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

/** Headings start at h3, whatever level the source starts with. */
export function markdown(source) {
  const lines = source.replace(/<!--[\s\S]*?-->/g, '').split('\n');
  const depths = lines.flatMap((line) => heading.exec(line)?.[1].length ?? []);
  return blocks(lines, 3 - Math.min(...depths, 6));
}

function blocks(lines, shift) {
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i += 1;
    } else if (fence.test(line)) {
      const start = (i += 1);
      while (i < lines.length && !fence.test(lines[i])) i += 1;
      out.push(html`<pre><code>${lines.slice(start, i).join('\n')}</code></pre>`);
      i += 1;
    } else if (heading.test(line)) {
      const [, marks, text] = heading.exec(line);
      const tag = raw(`h${Math.min(6, marks.length + shift)}`);
      out.push(html`<${tag}>${inline(text)}</${tag}>`);
      i += 1;
    } else if (item.test(line)) {
      const start = i;
      while (i < lines.length && (item.test(lines[i]) || /^\s+\S/.test(lines[i]))) i += 1;
      out.push(list(lines.slice(start, i), shift));
    } else {
      const start = i;
      while (i < lines.length && lines[i].trim() && ![heading, item, fence].some((block) => block.test(lines[i]))) i += 1;
      out.push(html`<p>${inline(lines.slice(start, i).join(' '))}</p>`);
    }
  }
  return out;
}

/** Lines indented below an item belong to it, including lists inside lists. */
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
    const nested = content.findIndex((line) => item.test(line));
    const text = nested < 0 ? content : content.slice(0, nested);
    return html`<li>${inline(text.join(' '))}${nested >= 0 && blocks(content.slice(nested), shift)}</li>`;
  });
  return html`<${tag}>${entries}</${tag}>`;
}
