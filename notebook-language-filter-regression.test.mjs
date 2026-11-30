import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { noteLanguages } from './pd-language.js';

test('the opened notebook updates language choices and keeps a valid selection', () => {
  const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
  const start = source.indexOf('function renderNotebook(){');
  const end = source.indexOf('function card(n){', start);
  assert.ok(start >= 0 && end > start);
  const first = { value: 'all' };
  let replacements = 0;
  const filter = {
    value: 'all',
    options: [first],
    replaceChildren(...options) {
      replacements++;
      this.options = options;
    },
  };
  const settings = { notebook: [], fontSize: 13 };
  let shown = '';
  let search = '';
  const context = {
    settings,
    document: {
      getElementById: () => filter,
      documentElement: { style: { setProperty() {} } },
    },
    $: selector => ({
      length: 1,
      val: () => selector === '#pd-search' ? search : filter.value,
      data: () => 'all',
      on() {},
      html(value) { if (selector === '#pd-list') shown = value; },
    }),
    Option: class {
      constructor(text, value) { Object.assign(this, { text, value }); }
    },
    getUiLocale: () => 'en',
    languageName: code => code.toUpperCase(),
    pdT: text => text,
    noteLanguages,
    card: note => note.text,
  };
  const render = vm.runInNewContext(source.slice(start, end) + '\nrenderNotebook;', context);
  render();
  assert.equal(replacements, 0);
  settings.notebook.push({ text: 'Old English fixture' }, { text: 'French fixture', language: 'FR' });
  render();
  assert.deepEqual(filter.options.map(option => option.value), ['all', 'en', 'fr']);
  assert.equal(filter.options[0], first);
  filter.value = 'fr';
  search = 'fixture';
  render();
  assert.equal(shown, 'French fixture');
  assert.equal(replacements, 1);
  settings.notebook.pop();
  render();
  assert.equal(filter.value, 'all');
  assert.equal(shown, 'Old English fixture');
  assert.equal(replacements, 2);
});
