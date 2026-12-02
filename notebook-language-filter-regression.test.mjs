import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { noteLanguages } from './pd-language.js';

test('the opened notebook updates language choices and keeps a valid selection', () => {
  const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
  const start = source.indexOf('function renderNotebook(');
  const end = source.indexOf('function card(', start);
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
  let writes = 0;
  const list = {
    set innerHTML(value) { this.shown = value; writes++; },
    querySelector() { return null; },
  };
  const search = { value:'' };
  const status = { value:'all', options:['all','new','starred'].map(value=>({value})) };
  const count = { textContent:'' };
  const elements = {
    'pd-list':list, 'pd-search':search, 'pd-note-language-filter':filter,
    'pd-note-status-filter':status, 'pd-notebook-count':count, 'pd-context-toggle':{dataset:{}},
  };
  const context = {
    settings,
    document: {
      getElementById: id => elements[id],
      querySelectorAll: () => [],
    },
    Option: class {
      constructor(text, value) { Object.assign(this, { text, value }); }
    },
    getUiLocale: () => 'en',
    languageName: code => code.toUpperCase(),
    pdT: text => text,
    esc: text => text,
    noteLanguages,
    card: note => note.text,
    notebookStatusLabels: () => ({ all:'All', new:'New', starred:'Favorites' }),
    updateNotebookContextToggle() {},
  };
  const render = vm.runInNewContext(source.slice(start, end) + '\nrenderNotebook;', context);
  render();
  assert.equal(replacements, 0);
  settings.notebook.push({ text: 'Old English fixture' }, { text: 'French fixture', language: 'FR' });
  render();
  assert.deepEqual(filter.options.map(option => option.value), ['all', 'en', 'fr']);
  assert.equal(filter.options[0], first);
  filter.value = 'fr';
  search.value = 'fixture';
  render();
  assert.equal(list.shown, 'French fixture');
  assert.equal(count.textContent, '표현 1개');
  assert.equal(replacements, 1);
  settings.notebook[1].favorite = true;
  render({updateCountsOnly:true});
  assert.equal(status.options[2].textContent,'Favorites (1)');
  assert.equal(writes,3);
  settings.notebook.pop();
  render();
  assert.equal(filter.value, 'all');
  assert.equal(list.shown, 'Old English fixture');
  assert.equal(replacements, 2);
});
