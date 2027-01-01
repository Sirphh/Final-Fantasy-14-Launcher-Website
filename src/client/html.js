// A template tag that escapes every value. The build and the browser both use it.

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

class Markup {
  constructor(text) {
    this.text = text;
  }

  toString() {
    return this.text;
  }
}

/** Marks text as finished markup, so html`` does not escape it again. */
export const raw = (text) => new Markup(String(text));

export const html = (strings, ...values) =>
  raw(strings.reduce((out, part, i) => out + render(values[i - 1]) + part));

function render(value) {
  if (value == null || value === false) return '';
  if (Array.isArray(value)) return value.map(render).join('');
  if (value instanceof Markup) return value.text;
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}
