import assert from 'node:assert/strict';
import { test } from 'node:test';
import { html } from '../src/client/html.js';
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

test('renders lists, continued lines and code blocks', () => {
  assert.equal(render('- One\n  goes on\n- Two\n  - Inner'), '<ul><li>One goes on</li><li>Two<ul><li>Inner</li></ul></li></ul>');
  assert.equal(render('1. One\n2. Two'), '<ol><li>One</li><li>Two</li></ol>');
  assert.equal(render('Text\nhere\n\n```sh\na < b\n\nc\n```\nMore'), '<p>Text here</p><pre><code>a &lt; b\n\nc</code></pre><p>More</p>');
});
