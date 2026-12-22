import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const chrome = process.env.PHRASE_DESK_TEST_CHROME;
const jquery = process.env.PHRASE_DESK_TEST_JQUERY;
const playwright = process.env.PHRASE_DESK_TEST_PLAYWRIGHT;

test('mobile notebook keeps full note content, compact disclosures and an unobstructed search', {
  skip: !chrome || !jquery || !playwright ? 'Set the existing browser-test environment variables' : false,
}, async () => {
  const src = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
  const css = fs.readFileSync(new URL('./style.css', import.meta.url), 'utf8');
  const extract = (a, b) => {
    const start = src.indexOf(a), end = src.indexOf(b, start);
    assert.ok(start >= 0 && end > start);
    return src.slice(start, end);
  };
  const meaning = 'A deliberately long saved definition. '.repeat(7).trim();
  const fixture = `
    const settings = {fontSize:13,notebook:[{id:'note-1',text:'questioning',meaning:${JSON.stringify(meaning)},language:'en',meaningLanguage:'ko',status:'new',source:'Example',tags:['example-tag'],context:'The complete saved context.',explanation:'The complete study explanation.'}]};
    const pdT=s=>s, pdUi=(s,...v)=>String.raw({raw:s},...v), esc=s=>String(s??''), norm=s=>String(s??'').trim();
    const getUiLocale=()=>'ko',languageName=s=>s,noteLanguages=n=>({language:n.language,meaningLanguage:n.meaningLanguage});
    const normalizeNoteContexts=n=>n.context?[{context:n.context,source:n.source}]:[];
    const ensureLearningStorageReady=async()=>true, closeModals=()=>{}, saveLearningData=()=>{}, updateSavedCount=()=>{}, toast=()=>{};
    const scope={}, pdCaptureChatWork=()=>scope, pdChatWorkCurrent=value=>value===scope, learningEditsReady=()=>true;
    const openManageModal=()=>{},openStudyCalendar=()=>{},openSaveModal=()=>{},enrichNotes=()=>{},openRepeatFinder=()=>{},openQuiz=()=>{},openQuizHistory=()=>{},openWritingPractice=()=>{},openEditNoteModal=()=>{};
    document.documentElement.style.setProperty('--pd-user-font-size','13px');
  `;
  const { chromium } = await import(pathToFileURL(playwright).href);
  const browser = await chromium.launch({ executablePath:chrome, headless:true });
  try {
    const page = await browser.newPage({ viewport:{width:390,height:770} });
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>:root{font-family:Arial,sans-serif;--SmartThemeBlurTintColor:#fcf2ef;--SmartThemeBodyColor:#49403b;--SmartThemeQuoteColor:#93b1c6}body{margin:0}'+css+'</style><button id="launcher" style="position:fixed;z-index:99999;width:25px;height:25px">X</button>');
    await page.addScriptTag({ content:fs.readFileSync(jquery,'utf8') });
    await page.addScriptTag({ content:fixture+extract('function closePhraseDesk()','async function openSaveModal(p={})')+extract('const NOTEBOOK_STATUS_MARKS','function missingFields(n)')+'\nwindow.openNotebook=openNotebook;' });
    await page.evaluate(()=>openNotebook());
    const result = await page.evaluate(()=>{
      const rect=s=>document.querySelector(s).getBoundingClientRect();
      const search=rect('#pd-search'), launcher=document.querySelector('#launcher');
      Object.assign(launcher.style,{left:(search.right-25)+'px',top:search.top+'px'});
      return {
        covered:!!document.elementFromPoint(search.right-12,search.top+12)?.closest('.pd-notebook'),
        header:rect('.pd-head').height, toolbar:rect('.pd-notebook-toolbar').height,
        root:rect('.pd-notebook').height, search:search.height, menu:rect('#pd-notebook-menu-button').height,
        sameRow:Math.abs(rect('.pd-note-context').top-rect('.pd-study-details').top)<1,
        overflow:document.querySelector('#pd-list').scrollWidth-document.querySelector('#pd-list').clientWidth,
      };
    });
    assert.equal(result.covered,true);
    assert.ok(result.header<=43 && result.toolbar<=100);
    assert.equal(result.root,750);
    assert.equal(result.search,30);
    assert.equal(result.menu,30);
    assert.equal(result.sameRow,true);
    assert.ok(result.overflow<=1);
    assert.equal(await page.locator('.pd-note .pd-meaning').textContent(),meaning);
    assert.equal(await page.locator('.pd-note-languages').count(),0);
    assert.equal(await page.locator('.pd-note .pd-source').textContent(),'Example');
    assert.equal(await page.locator('.pd-note .pd-tags').textContent(),'example-tag');
    assert.equal(await page.locator('#pd-note-language-filter option[value="en"]').count(),1);
    await page.locator('#pd-note-language-filter').selectOption('en');
    assert.equal(await page.locator('.pd-note').count(),1);
    await page.locator('#pd-note-language-filter').selectOption('all');

    await page.locator('.pd-note-context summary').click();
    assert.equal(await page.locator('.pd-note-context .pd-context div').textContent(),'The complete saved context.');
    await page.locator('.pd-note-context summary').click();
    await page.locator('.pd-study-details summary').click();
    assert.equal(await page.locator('.pd-study-details pre').textContent(),'The complete study explanation.');
    await page.locator('#pd-notebook-menu-button').click();
    const anchor = await page.evaluate(()=>{
      const a=document.querySelector('#pd-notebook-menu-button').getBoundingClientRect();
      const b=document.querySelector('#pd-notebook-menu').getBoundingClientRect();
      return {gap:b.top-a.bottom, right:b.right-a.right};
    });
    assert.ok(Math.abs(anchor.gap-5)<1 && Math.abs(anchor.right)<1);
    await page.locator('#pd-notebook-menu-button').click();
    await page.locator('#pd-search').fill('not-found');
    assert.equal(await page.locator('.pd-note').count(),0);
    await page.locator('#pd-search').fill('questioning');
    assert.equal(await page.locator('.pd-note').count(),1);
  } finally { await browser.close(); }
});
