import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { loadPhraseDesk, cannedCanonical } from './test-helpers.mjs';

const textNode = nodeValue => ({nodeType:3,nodeValue});
function element(tag, ...childNodes) {
  return {nodeType:1,childNodes,matches(selector) {
    return selector.split(',').includes(tag);
  }};
}
// ST wraps quoted dialogue in q before rendering Markdown. Model only the
// resulting DOM boundaries here; exercise the actual Range offsets with a spy.
function quoteFixture(view) {
  return element('div',...view.split('\n\n').map(paragraph =>
    element('p',...paragraph.split('\n').flatMap((line,index) => [
      ...(index ? [element('br')] : []),
      ...line.split(/(".*?")/g).filter(Boolean).map(part => part.startsWith('"') && part.endsWith('"')
        ? element('q',textNode(part)) : textNode(part))
    ]))));
}
function observeRanges(api,root,allowed) {
  const actual = [];
  const document = api.sandbox.document;
  const oldCreateElement = document.createElement;
  // Preserve the inert HTML parser used by the real candidate matcher.
  document.createElement = tag => tag === 'span'
    ? {className:'',setAttribute(){},appendChild(child){this.textContent=child.textContent;}}
    : oldCreateElement(tag);
  const all = api.pdBilingualTextRuns(root).flat();
  const original = all.map(node=>node.nodeValue).join('');
  const positions = new Map();
  let offset=0;
  for(const node of all) { positions.set(node,offset); offset+=node.nodeValue.length; }
  document.createRange = () => {
    let start,end;
    return {
      setStart(node,at){assert.ok(at>=0&&at<=node.nodeValue.length);start=positions.get(node)+at;},
      setEnd(node,at){assert.ok(at>=0&&at<=node.nodeValue.length);end=positions.get(node)+at;},
      extractContents(){return {textContent:original.slice(start,end)};},
      insertNode(span){assert.equal(span.className,'pd-bilingual-blur');actual.push(span.textContent);}
    };
  };
  // Single text-node runs are the unchanged fast path. Provide the same
  // observable fragment replacement used by that path.
  document.createDocumentFragment = () => ({children:[],appendChild(child){this.children.push(child);}});
  document.createTextNode = textNode;
  for(const node of all) node.parentNode={replaceChild(frag){for(const child of frag.children)if(child.className==='pd-bilingual-blur') actual.push(child.textContent);}};
  api.wrapPhraseDeskBlurMatchesInRuns(root,allowed);
  return actual;
}

test('ST-quoted dialogue is blurred in all five paired layouts and three bracket styles', () => {
  const api=loadPhraseDesk();
  const {record}=cannedCanonical(api,'"I missed you."\n\nHe smiled.',['보고 싶었어.','그는 웃었다.']);
  assert.equal(record.complete,true);
  for(const [style,open,close] of [['square','[',']'],['round','(',')'],['curly','{','}']]) {
    api.settings.bilingualBracket=style;
    for(const mode of ['dialogue','full:side_sentence','full:below_sentence','full:by_line','full:by_paragraph']) {
      const view=api.renderCanonicalTranslation(record,mode);
      const allowed=api.bilingualTranslationCandidates(record,style,mode);
      const root=quoteFixture(view);
      const wrapped=observeRanges(api,root,allowed);
      const below=!['dialogue','full:side_sentence'].includes(mode);
      assert.ok(wrapped.includes(open+(below?'"보고 싶었어."':'보고 싶었어.')+close),mode+' '+style+': '+wrapped);
      if(mode!=='dialogue') assert.ok(wrapped.includes(open+'그는 웃었다.'+close));
      assert.equal(wrapped.length,mode==='dialogue'?1:2);
    }
  }
});

test('a split bracket may contain quote/emphasis; original, code, and cross-block brackets stay readable', () => {
  const api=loadPhraseDesk();
  const root=element('div',
    element('p',textNode('[원문] ['),element('q',textNode('"번역 '),element('em',textNode('강조')),textNode('"')),textNode('] ['),element('strong',textNode('두번째')),textNode(']')),
    element('p',textNode('['),element('code',textNode('코드')),textNode(']')),
    element('p',textNode('[')),element('p',textNode('다른단락]')),
    element('p',textNode('['),element('br'),textNode('다른줄]')));
  const wrapped=observeRanges(api,root,new Set(['"번역 강조"','두번째','코드','다른단락','다른줄']));
  assert.deepEqual(wrapped,['[두번째]','["번역 강조"]']);
});

const chrome=process.env.PHRASE_DESK_TEST_CHROME;
test('native browser DOM preserves quote/emphasis on wrap, unwrap, reveal and legacy bracket conversion',
  {skip:!chrome?'Set PHRASE_DESK_TEST_CHROME for native DOM regression':false}, async () => {
  const source=fs.readFileSync(new URL('./index.js',import.meta.url),'utf8');
  const css=fs.readFileSync(new URL('./style.css',import.meta.url),'utf8');
  const brackets=source.slice(source.indexOf('function pdBilingualBrackets('),source.indexOf('function renderCanonicalPartialDialogue('));
  const unwrap=source.slice(source.indexOf('function unwrapPhraseDeskBlurSpans('),source.indexOf('function bilingualRootMessageKey('));
  const matcher=source.slice(source.indexOf('function pdBilingualBracketMatches('),source.indexOf('function bilingualTranslationCandidates('));
  const wrapper=source.slice(source.indexOf('function pdCreateBlurSpan('),source.indexOf('function bracketMeaningText('));
  const scenario=String.raw`
const settings={bilingualBracket:'square'};
const pdT=x=>x, logDebug=()=>{};
const bilingualBracketAllowed=(body,allowed)=>allowed===null?/[가-힣]/.test(body):allowed.has(body);
const assert=(ok,message)=>{if(!ok)throw Error(message)};
try {
  const body=document.querySelector('.mes_text');
  const before=body.innerHTML;
  const allowed=new Set(['"보고 싶었어."','그는 웃었다.','강조 번역']);
  wrapPhraseDeskBlurMatchesInRuns(body,allowed);
  let spans=[...body.querySelectorAll('.pd-bilingual-blur')];
  assert(spans.length===3,'all three translated brackets');
  assert(spans[0].querySelector('q')?.textContent==='"보고 싶었어."','quote preserved');
  assert(spans[2].querySelector('em')?.textContent==='강조','emphasis preserved');
  assert(getComputedStyle(spans[0]).filter==='blur(4px)','quote filter');
  assert(getComputedStyle(spans[1]).filter==='blur(4px)','narration filter');
  spans[0].classList.add('pd-blur-revealed');
  assert(getComputedStyle(spans[0]).filter==='none','reveal');
  unwrapPhraseDeskBlurSpans(body);
  assert(body.innerHTML===before,'unwrap respects markup');
  wrapPhraseDeskBlurMatchesInRuns(body,allowed);
  assert(body.querySelectorAll('.pd-bilingual-blur').length===3,'repeated decorate');
  unwrapPhraseDeskBlurSpans(body);
  settings.bilingualBracket='round';
  wrapPhraseDeskBlurMatchesInRuns(body,null);
  assert(body.querySelector('.pd-bilingual-blur').textContent==='("보고 싶었어.")','legacy delimiter');
  unwrapPhraseDeskBlurSpans(body);
  assert(body.innerHTML===before,'legacy unwrap restores original delimiter');
  document.querySelector('#result').textContent='PASS';
} catch(e) {document.querySelector('#result').textContent='FAIL: '+e.message;}
`;
  const html='<!doctype html><html class="pd-bilingual-blur-enabled"><head><meta charset="utf-8"><style>'+css+' .pd-bilingual-blur{transition:none!important}</style></head><body><div class="mes_text"><p><q>"I missed you."</q><br>[<q>"보고 싶었어."</q>]</p><p>He smiled. [그는 웃었다.]</p><p>Original [<em>강조</em> 번역]</p></div><pre id="result">PENDING</pre><script>'+brackets+unwrap+matcher+wrapper+scenario+'</script>';
  if (process.env.PHRASE_DESK_TEST_PLAYWRIGHT) {
    const {chromium}=await import(pathToFileURL(process.env.PHRASE_DESK_TEST_PLAYWRIGHT).href);
    const browser=await chromium.launch({executablePath:chrome,headless:true});
    try {
      const page=await browser.newPage();
      await page.setContent(html);
      assert.equal(await page.locator('#result').textContent(),'PASS');
    } finally {await browser.close();}
    return;
  }
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pd-blur-browser-'));
  try {
    const file=path.join(dir,'test.html');fs.writeFileSync(file,html);
    const result=spawnSync(chrome,['--headless','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--dump-dom','--user-data-dir='+path.join(dir,'profile'),pathToFileURL(file).href],{encoding:'utf8',timeout:30000});
    assert.equal(result.status,0,result.stderr);
    assert.match(result.stdout,/<pre id="result">PASS<\/pre>/,result.stdout.match(/<pre id="result">.*?<\/pre>/)?.[0]||result.stderr);
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
