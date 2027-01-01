import assert from 'node:assert/strict';
import { test } from 'node:test';
import { groupCode, html } from '../src/client/html.js';
import { markdown } from '../src/client/markdown.js';

const render = (source) => String(html`${markdown(source)}`);

test('escapes markup and refuses unsafe links', () => {
  assert.equal(render('<img src=x onerror=alert(1)>'), '<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  assert.equal(render('`<b>`'), '<p><code>&lt;b&gt;</code></p>');
  assert.equal(render('[here](javascript:alert(1))'), '<p>[here](javascript:alert(1))</p>');
  assert.equal(render('[here](https://example.com/"onclick="x)'), '<p><a href="https://example.com/&quot;onclick=&quot;x">here</a></p>');
  assert.equal(render('Before<!-- hidden -->after'), '<p>Beforeafter</p>');
});

test('starts headings at h3', () => {
  assert.equal(render('# One\n## Two'), '<h3>One</h3><h4>Two</h4>');
  assert.equal(render('### One\n#### Two'), '<h3>One</h3><h4>Two</h4>');
});

test('renders inline styles and links', () => {
  assert.equal(
    render('**Bold with `code`**, *soft*, 2 * 3 * 4 and snake_case.'),
    '<p><strong>Bold with <code>code</code></strong>, <em>soft</em>, 2 * 3 * 4 and snake_case.</p>',
  );
  assert.equal(
    render('See [the guide](https://example.com/a) or https://example.com/b.'),
    '<p>See <a href="https://example.com/a">the guide</a> or <a href="https://example.com/b">https://example.com/b</a>.</p>',
  );
});

test('groups inline code with the punctuation around it', () => {
  const group = (text) => `<span class="nowrap">${text}</span>`;
  assert.equal(groupCode(render('`a`, (`b`), (`c` or `d`) `e`')), `<p>${group('<code>a</code>,')} ${group('(<code>b</code>),')} ${group('(<code>c</code>')} or ${group('<code>d</code>)')} <code>e</code></p>`);
  assert.equal(groupCode(render('```\na.\n```\n.')), '<pre><code>a.</code></pre><p>.</p>');
});

test('renders lists, continued lines and code blocks', () => {
  assert.equal(render('- One\n  goes on\n- Two\n  - Inner'), '<ul><li>One goes on</li><li>Two<ul><li>Inner</li></ul></li></ul>');
  assert.equal(render('1. One\n2. Two'), '<ol><li>One</li><li>Two</li></ol>');
  assert.equal(render('Text\nhere\n\n```sh\na < b\n\nc\n```\nMore'), '<p>Text here</p><pre><code>a &lt; b\n\nc</code></pre><p>More</p>');
});

test('renders what belongs to an item inside it', () => {
  assert.equal(
    render('- One\n\n  ```sh\n  a\n  ```\n- Two\n\n  Text'),
    '<ul><li>One<pre><code>a</code></pre></li><li>Two<p>Text</p></li></ul>',
  );
});

test('renders quotes, notices, tables and lines', () => {
  assert.equal(render('> One\n> two\n\nThree'), '<blockquote><p>One two</p></blockquote><p>Three</p>');
  assert.equal(render('> [!WARNING]\n> Save **first**.'), '<div class="notice"><p><strong>Warning</strong></p><p>Save <strong>first</strong>.</p></div>');
  assert.equal(
    render('| A | B |\n| --- | :-: |\n| `1` | <b> |'),
    '<div class="table"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td><code>1</code></td><td>&lt;b&gt;</td></tr></tbody></table></div>',
  );
  assert.equal(render('One\n\n---\n\nTwo'), '<p>One</p><hr><p>Two</p>');
});

test('links to pictures instead of loading them', () => {
  assert.equal(render('![Home page](https://example.com/home.png)'), '<p><a href="https://example.com/home.png">Home page</a></p>');
});

test('sets sections about security apart', () => {
  assert.equal(
    render('## Fixed\nA\n## Security\nB\n### Details\nC\n## Changed\nD'),
    '<h3>Fixed</h3><p>A</p><div class="notice"><h3>Security</h3><p>B</p><h4>Details</h4><p>C</p></div><h3>Changed</h3><p>D</p>',
  );
  assert.equal(
    render('## Security\nA\n\n**Full changelog:** https://example.com/b'),
    '<div class="notice"><h3>Security</h3><p>A</p></div><p><strong>Full changelog:</strong> <a href="https://example.com/b">https://example.com/b</a></p>',
  );
});
