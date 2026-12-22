import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const start = source.indexOf('let pdAaScrollRevision = 0;');
const end = source.indexOf('function pdRunBilingualDecoration(', start);
assert.ok(start >= 0 && end > start);
const snippet = source.slice(start, end);

test('Aa scroll correction is scoped to the explicit swap and restores host styles', () => {
  const properties = new Map([['scroll-behavior', ['smooth', 'important']]]);
  const style = {
    getPropertyValue: key => properties.get(key)?.[0] || '',
    getPropertyPriority: key => properties.get(key)?.[1] || '',
    setProperty: (key, value, priority) => properties.set(key, [value, priority]),
    removeProperty: key => properties.delete(key),
  };
  let top = 270, height = 1200, before = 250, messageHeight = 160, active = true;
  const chat = { isConnected: true, clientHeight: 400, clientTop: 2, style,
    get scrollTop() { return top; }, set scrollTop(value) { top = Math.max(0, Math.min(value, height - this.clientHeight)); },
    get scrollHeight() { return height; }, getBoundingClientRect: () => ({ top: 10 }),
    contains: node => node === mes,
  };
  const mes = { isConnected: true, querySelector: () => null, getBoundingClientRect: () => ({
    top: 12 + before - top, bottom: 12 + before - top + messageHeight, height: messageHeight,
  }) };
  const jobs = new Map(), frames = [];
  const run = new Function('pdChatWorkCurrent', 'pdBilingualDecorationJobs', 'requestAnimationFrame', snippet.slice(0, snippet.indexOf('function pdToggleOriginalPreviews(')) + '\nreturn pdWithAaScrollPosition;')(() => active, jobs, fn => frames.push(fn));
  run(chat, [mes], {}, () => { before += 180; height += 400; top = height - chat.clientHeight; });
  assert.equal(top, 450);
  assert.deepEqual([...properties], [['scroll-behavior', ['smooth', 'important']]]);
  top = height - chat.clientHeight;
  run(chat, [mes], {}, () => { height += 200; top = 0; });
  assert.equal(top, height - chat.clientHeight);
  top = 450;
  run(chat, [mes], {}, () => { active = false; top = 0; });
  assert.equal(top, 0, 'do not restore into a changed chat');
  active = true;
  assert.throws(() => run(chat, [mes], {}, () => { throw Error('swap'); }), /swap/);
  assert.deepEqual([...properties], [['scroll-behavior', ['smooth', 'important']]]);
  assert.equal(frames.length, 0, 'no extra frame for an ordinary swap');
  assert.doesNotMatch(snippet, /setTimeout\(|setInterval\(|MutationObserver|addEventListener\(/);
  assert.equal((snippet.match(/requestAnimationFrame\(/g) || []).length, 1);
  // Only one correction is allowed for already-pending bilingual decoration.
  top=450; jobs.set(0,{});
  run(chat,[mes],{},()=>{before+=100;top=0;});
  assert.equal(frames.length,1);
  const restored=top; before+=50; jobs.clear(); frames.shift()();
  assert.equal(top,restored+50);
  assert.equal(frames.length,0);
  // If the reader has moved, or a later swap supersedes this frame, never restore the old position.
  jobs.set(0,{}); run(chat,[mes],{},()=>{}); top+=30; const moved=top;
  frames.shift()(); assert.equal(top,moved);
  run(chat,[mes],{},()=>{}); jobs.clear(); run(chat,[mes],{},()=>{before+=40;});
  const newer=top; before+=30; frames.shift()(); assert.equal(top,newer);
  jobs.set(0,{}); run(chat,[mes],{},()=>{}); active=false; before+=30;
  const inactive=top; frames.shift()(); assert.equal(top,inactive);
  assert.deepEqual([...properties], [['scroll-behavior', ['smooth', 'important']]]);
});

test('Aa round trip keeps the visible message and bottom in a real scroll container',
  { skip: !process.env.PHRASE_DESK_TEST_CHROME ? 'Set PHRASE_DESK_TEST_CHROME' : false }, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pd-aa-scroll-'));
    try {
      const fixture = String.raw`
const chatEl = document.getElementById('chat');
const chat = Array.from({length: 18}, (_, idx) => ({
  mes: '<div style="height:' + (100 + idx % 3 * 30) + 'px">original ' + idx + '</div>',
  extra: { display_text: '<div style="height:' + (210 + idx % 3 * 60) + 'px">translated ' + idx + '</div>' },
}));
const pdOriginalPreviews = new Map();
const pdReasoningViews = new WeakMap();
const settings = {translateReasoning:false};
const pdBilingualDecorationJobs = new Map();
const scope = {chat};
const pdCaptureChatWork = () => scope;
const pdChatWorkCurrent = value => value === scope;
const pdMessageWorkCurrent = work => pdChatWorkCurrent(work.scope) && chat[work.idx] === work.msg;
const pdButtonHasSavedTranslation = () => true;
const pdOwnsDisplay = () => true;
const pdSwipeId = () => 0;
const pdMessageWorkSource = msg => msg.mes;
const pdCurrentRawMessageSource = msg => msg.mes;
const noteSource = () => '';
const renderMessageHtml = source => source;
const PD_EDIT_FIELD_SELECTOR = 'textarea';
const logDebug = data => { throw Error(JSON.stringify(data)); };
const scheduleBilingualDomDecoration = () => {};
const assert = (ok, message) => { if (!ok) throw Error(message); };
for (const [idx, msg] of chat.entries()) {
  const mes = document.createElement('div');
  mes.className = 'mes';
  mes.setAttribute('mesid', idx);
  mes.innerHTML = '<div class="mes_text">' + msg.extra.display_text + '</div>';
  chatEl.append(mes);
}
const nodes = [...chatEl.querySelectorAll('.mes_text > div')];
const initial = JSON.stringify(chat);
const anchor = chatEl.children[7];
const readingFraction = mes => {
  const block=mes.querySelector('.mes_text > div').getBoundingClientRect();
  return (chatEl.getBoundingClientRect().top + chatEl.clientTop - block.top) / block.height;
};
const sameReading = (mes, fraction) => Math.abs(readingFraction(mes) - fraction) * mes.querySelector('.mes_text > div').getBoundingClientRect().height <= 2;
const atBottom = () => Math.abs(chatEl.scrollHeight - chatEl.clientHeight - chatEl.scrollTop) <= 2;
`;
      const extract = name => {
        const at=source.indexOf('function '+name+'(');
        const end=source.indexOf('\n}',at);
        assert.ok(at>=0&&end>at,name);
        return source.slice(at,end+2);
      };
      const originalHelpers = extract('pdSyncReasoningDisplay')+'\n'+extract('pdApplyReasoningDisplay')+'\n'+source.slice(source.indexOf('function pdRefreshOriginalPreviewButton('), start);
      const scenario = String.raw`
try {
  chatEl.scrollTop = anchor.offsetTop - chatEl.offsetTop + 32;
  const before = readingFraction(anchor);
  assert(before > 0 && before < 0.5, 'start within message');
  for (let i = 0; i < 3; i++) {
    pdToggleOriginalPreviews();
    assert(sameReading(anchor,before) && !atBottom(), 'original swap lost reading fraction: ' + readingFraction(anchor));
    assert(pdOriginalPreviews.size === chat.length, 'original preview missing');
    pdToggleOriginalPreviews();
    assert(sameReading(anchor,before) && !atBottom(), 'translated swap lost reading fraction: ' + readingFraction(anchor));
    assert(!pdOriginalPreviews.size, 'preview not cleared');
    assert(nodes.every((node, i) => node === chatEl.children[i].querySelector('.mes_text > div')), 'translation nodes replaced');
  }
  // Scrolling while original preview is active must use the new reading position.
  pdToggleOriginalPreviews();
  const later = chatEl.children[10];
  chatEl.scrollTop += later.getBoundingClientRect().top - chatEl.getBoundingClientRect().top + 20;
  const laterFraction = readingFraction(later);
  pdToggleOriginalPreviews();
  assert(sameReading(later,laterFraction), 'scroll during preview lost');
  chatEl.scrollTop = chatEl.scrollHeight;
  pdToggleOriginalPreviews();
  assert(atBottom(), 'original bottom lost');
  pdToggleOriginalPreviews();
  assert(atBottom(), 'translated bottom lost');
  assert(JSON.stringify(chat) === initial, 'chat data changed');
  document.getElementById('result').textContent = 'PASS';
} catch(error) { document.getElementById('result').textContent = 'FAIL: ' + error.message; }
`;
      for (const [width, height] of [[860, 600], [340, 470], [700, 280]]) {
        const html = '<!doctype html><meta charset="utf-8"><style>body{margin:0}#chat{position:relative;width:' + width + 'px;height:' + height + 'px;overflow:auto;display:flex;flex-direction:column;border:2px solid black}.mes{flex-shrink:0;padding:4px}</style>' +
          '<div id="chat"></div><button id="pd-study-open">Aa</button><pre id="result">PENDING</pre><script>' + fixture + originalHelpers + snippet + scenario + '</script>';
        const file = path.join(dir, 'index.html');
        fs.writeFileSync(file, html);
        const result = spawnSync(process.env.PHRASE_DESK_TEST_CHROME, ['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-first-run','--disable-background-networking','--user-data-dir=' + path.join(dir,'profile'),'--dump-dom',pathToFileURL(file).href], {encoding:'utf8',timeout:45000,maxBuffer:5*1024*1024});
        assert.equal(result.status, 0, result.stderr);
        assert.match(result.stdout, /<pre id="result">PASS<\/pre>/, result.stdout.match(/<pre id="result">.*?<\/pre>/)?.[0]);
      }
    } finally { fs.rmSync(dir, {recursive:true,force:true,maxRetries:4,retryDelay:150}); }
});

