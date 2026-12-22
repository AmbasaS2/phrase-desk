import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { noteLanguages } from './pd-language.js';

function notebookHarness() {
  const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
  const start = source.indexOf('function renderNotebook(');
  const end = source.indexOf('function card(', start);
  const labelsStart = source.indexOf('const NOTEBOOK_STATUS_MARKS');
  const labelsEnd = source.indexOf('const NOTEBOOK_PAGE_SIZE', labelsStart);
  const pageSize = Number(source.match(/const NOTEBOOK_PAGE_SIZE = (\d+);/)[1]);
  assert.ok(start >= 0 && end > start && labelsStart >= 0 && labelsEnd > labelsStart);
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
    closest() { return null; },
  };
  const search = { value:'' };
  const status = { value:'all', options:['all','new','starred'].map(value=>({value})) };
  const count = { textContent:'' };
  const pager = { dataset:{}, hidden:true };
  const previous = {};
  const next = {};
  const elements = {
    'pd-list':list, 'pd-search':search, 'pd-note-language-filter':filter,
    'pd-note-status-filter':status, 'pd-notebook-count':count, 'pd-context-toggle':{dataset:{}},
    'pd-notebook-pages':pager, 'pd-notebook-prev':previous, 'pd-notebook-next':next, 'pd-notebook-page':{},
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
    NOTEBOOK_PAGE_SIZE:pageSize,
    card: note => note.text,
    updateNotebookContextToggle() {},
  };
  const render = vm.runInNewContext(source.slice(labelsStart, labelsEnd) + source.slice(start, end) + '\nrenderNotebook;', context);
  return { render, settings, first, filter, search, status, count, list, pager, previous, next, pageSize,
    replacements:() => replacements, writes:() => writes };
}

test('the opened notebook updates language choices and keeps a valid selection', () => {
  const { render, settings, first, filter, search, status, count, list, replacements, writes } = notebookHarness();
  render();
  assert.equal(replacements(), 0);
  settings.notebook.push({ text: 'Old English fixture' }, { text: 'French fixture', language: 'FR' });
  render();
  assert.deepEqual(filter.options.map(option => option.value), ['all', 'en', 'fr']);
  assert.equal(filter.options[0], first);
  filter.value = 'fr';
  search.value = 'fixture';
  render();
  assert.equal(list.shown, 'French fixture');
  assert.equal(count.textContent, '표현 1개');
  assert.equal(replacements(), 1);
  settings.notebook[1].favorite = true;
  render({updateCountsOnly:true});
  assert.equal(status.options[0].textContent, '전체 (1)');
  assert.equal(status.options[1].textContent, '○ 새 표현 (1)');
  assert.equal(status.options[2].textContent, '★ 즐겨찾기 (1)');
  assert.equal(writes(),3);
  settings.notebook.pop();
  render();
  assert.equal(filter.value, 'all');
  assert.equal(list.shown, 'Old English fixture');
  assert.equal(replacements(), 2);
});

test('notebook pages bound card rendering while totals and search cover 1,201 notes', () => {
  const { render, settings, search, count, list, pager, previous, next, pageSize, writes } = notebookHarness();
  settings.notebook = Array.from({ length:1201 }, (_, index) => ({ text:`<card ${index}>` }));
  render();
  assert.equal(list.shown.match(/<card /g).length, pageSize);
  assert.equal(count.textContent, '표현 1201개');
  assert.equal(pager.hidden, false);
  assert.equal(previous.disabled, true);
  assert.equal(next.disabled, false);
  assert.equal(pager.dataset.page, '1');

  list.scrollTop = 100;
  render({ pageDelta:1 });
  assert.match(list.shown, new RegExp(`^<card ${pageSize}>`));
  assert.equal(list.scrollTop, 0);
  assert.equal(pager.dataset.page, '2');
  const before = writes();
  render({ updateCountsOnly:true });
  assert.equal(writes(), before);

  render({ pageDelta:100 });
  assert.equal(list.shown, '<card 1200>');
  assert.equal(next.disabled, true);
  settings.notebook.pop();
  render();
  assert.equal(list.shown.match(/<card /g).length, pageSize);
  assert.equal(pager.dataset.page, String(1200 / pageSize));

  search.value = '<card 1199>';
  render({ resetPage:true });
  assert.equal(list.shown, '<card 1199>');
  assert.equal(count.textContent, '표현 1개');
  assert.equal(pager.hidden, true);
  assert.equal(pager.dataset.page, '1');
});
