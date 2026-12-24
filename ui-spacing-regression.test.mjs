import assert from 'node:assert/strict';
import fs from 'node:fs';

const indexSource = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const cssSource = fs.readFileSync(new URL('./style.css', import.meta.url), 'utf8');

assert.match(cssSource, /@supports \(-webkit-touch-callout: none\)\s*\{\s*@media \(max-width: 650px\)\s*\{\s*\.pd-notebook #pd-search\s*\{[^}]*font-size:\s*max\(16px,/,
  'iOS notebook search must keep its zoom-safe size through the original 650px viewport range');

const fallbackStart = cssSource.indexOf('@supports not (container-type: size) {');
const modernLayout = cssSource.indexOf('@container (max-width: 578px)', fallbackStart);
assert.ok(fallbackStart >= 0 && modernLayout > fallbackStart);
const narrowFallback = cssSource.slice(fallbackStart, modernLayout);
assert.match(narrowFallback, /@media \(max-width: 604px\)/);
assert.match(narrowFallback, /\.pd-filterbar\s*\{\s*display:\s*none !important;/);
assert.match(narrowFallback, /#pd-note-status-filter\s*\{\s*display:\s*block;[^}]*grid-row:\s*2;/);
assert.match(narrowFallback, /#pd-note-language-filter\s*\{[^}]*grid-row:\s*2;/);
assert.match(narrowFallback, /\.pd-notebook-search-field\s*\{[^}]*grid-row:\s*1;/);
assert.match(narrowFallback, /\.pd-notebook-menu-anchor\s*\{[^}]*grid-row:\s*1;/);
assert.match(cssSource, /#pd-notebook-menu\s*\{[^}]*max-width:\s*calc\(100vw - 50px\);[^}]*max-width:\s*calc\(100cqw/);
assert.match(cssSource, /#pd-notebook-menu\s*\{[^}]*max-height:\s*min\(330px, 57vh\);[^}]*max-height:\s*min\(330px, 57dvh/);

for (const id of ['pd-practice-submit', 'pd-save-note', 'pd-update-note']) {
  const wrappedButton = new RegExp(
    `<div class="pd-submit-actions"><button id="${id}"[^>]*>`,
  );
  assert.match(indexSource, wrappedButton, `${id} must use the shared submit action wrapper`);
}

assert.doesNotMatch(
  indexSource,
  /<\/textarea>\s*<button[^>]*class="[^"]*pd-primary/,
  'modal textarea and primary submit button must not remain directly adjacent',
);

assert.match(
  cssSource,
  /\.pd-submit-actions\s*\{[^}]*margin-top:\s*10px\s*!important;/s,
  'submit action wrapper must provide a visible top gap',
);

assert.match(
  cssSource,
  /\.pd-repeat-list\s*\{[^}]*margin:\s*8px\s+0\s+12px\s*!important;/s,
  'repeat-expression save button must retain list-to-button spacing',
);

assert.match(
  cssSource,
  /\.pd-modal\s+label\.pd-repeat-row\s*\{[^}]*display:\s*flex\s*!important;[^}]*margin:\s*0\s*!important;/s,
  'repeat-expression rows must override the generic modal label layout',
);

assert.match(
  cssSource,
  /\.pd-feedback\s*\{[^}]*margin:\s*10px\s+0\s+14px\s*!important;/s,
  'quiz next button must retain feedback-to-button spacing',
);

// Selection Aa is a transient action, not the send-row preview toggle.
assert.match(cssSource, /\.pd-selection-bubble\s*\{[^}]*width:30px\s*!important;[^}]*height:24px\s*!important;[^}]*border:0\s*!important;[^}]*border-radius:6px\s*!important;[^}]*font-size:12px\s*!important;[^}]*font-weight:400\s*!important;/);
assert.match(cssSource, /\.pd-selection-bubble\s*\{\s*background:\s*var\(--pd-surface\)\s*!important;/);
assert.match(cssSource, /\.pd-selection-bubble:focus-visible\s*\{\s*outline:\s*2px solid var\(--pd-muted\)\s*!important;/);
const selectionGeometry = indexSource.slice(indexSource.indexOf('function selectionBubblePosition('), indexSource.indexOf('function selectionPayloadStillCurrent('));
const { selectionBubblePosition, selectionActionMenuPosition } = new Function(selectionGeometry + '\nreturn {selectionBubblePosition, selectionActionMenuPosition};')();
const phone = {left:0,top:0,width:390,height:844};
const chat = {left:16,top:110,right:374,bottom:752};
const composer = {left:0,top:740,right:390,bottom:844};
const rect = (left,top,right,bottom) => ({left,top,right,bottom,width:right-left,height:bottom-top});
// The button ends at the selected line's right edge, not beyond it.
assert.deepEqual(selectionBubblePosition(phone,chat,composer,[rect(60,300,350,324),rect(24,365,175,390)]),{left:145,top:398});
assert.deepEqual(selectionBubblePosition(phone,chat,composer,[rect(24,650,350,675),rect(24,685,175,710)]),{left:145,top:618});
assert.deepEqual(selectionBubblePosition(phone,chat,composer,[rect(24,650,350,675),rect(24,700,350,725)]),{left:320,top:618});
assert.deepEqual(selectionBubblePosition(phone,chat,composer,[rect(24,200,350,224),rect(24,230,350,254)]),{left:320,top:262});
assert.deepEqual(selectionBubblePosition({left:0,top:0,width:390,height:844},null,composer,[rect(24,52,175,76)]),{left:145,top:84});
assert.deepEqual(selectionBubblePosition({left:30,top:40,width:250,height:450},chat,composer,[rect(44,200,170,260)]),{left:140,top:268});
assert.deepEqual(selectionBubblePosition({left:0,top:0,width:844,height:390},{left:150,right:694,top:50,bottom:330},{left:0,right:844,top:310,bottom:390},[rect(200,90,310,125)]),{left:280,top:133});
assert.deepEqual(selectionBubblePosition({left:0,top:0,width:1440,height:900},{left:420,right:1020,top:100,bottom:800},null,[rect(450,200,600,225)]),{left:570,top:233});
// Reported selection in an upper message: remain immediately below it.
assert.deepEqual(selectionBubblePosition({left:0,top:0,width:494,height:727},{left:7,right:487,top:68,bottom:623},{left:0,right:494,top:623,bottom:727},[rect(141,124,465,149),rect(30,250,270,275)]),{left:240,top:283});
// Cropped screenshot geometry: selected right edge 112, button right edge 112.
const cropped = selectionBubblePosition(phone,null,null,[rect(13,16,112,41)]);
assert.deepEqual(cropped,{left:82,top:49});
assert.equal(cropped.left + 30,112);
assert.deepEqual(selectionBubblePosition(phone,chat,composer,[rect(24,500,175,525),rect(24,800,175,825)]),{left:145,top:533});
// Extremely narrow selections near the left edge must not put the button offscreen.
assert.deepEqual(selectionBubblePosition(phone,chat,composer,[rect(24,300,40,325)]),{left:22,top:333});
assert.equal(selectionBubblePosition(phone,chat,composer,[rect(24,800,175,825)]),null);
assert.equal(selectionBubblePosition({left:0,top:0,width:20,height:20},null,null,[rect(0,0,10,10)]),null);
assert.match(indexSource,/function showSelectionBubble\(payload\)\s*\{\s*const r = selectionRect\(true\);/);
assert.deepEqual(selectionActionMenuPosition(phone,{left:318,right:362,top:684,bottom:728},190,80),{left:172,top:598});
assert.deepEqual(selectionActionMenuPosition({left:30,top:100,width:250,height:400},{left:224,right:268,top:112,bottom:156},190,80),{left:78,top:162});
assert.deepEqual(selectionActionMenuPosition(phone,{left:5,right:49,top:20,bottom:64},190,80),{left:8,top:70});
const selectionMenu = indexSource.slice(indexSource.indexOf('function openSelectionActionMenu('),indexSource.indexOf('function buildSelectionExplainPrompt('));
assert.match(selectionMenu,/menu\.css\(selectionActionMenuPosition\([^;]+;\s*\/\/[\s\S]*?window\.getSelection\?\.\(\)\?\.removeAllRanges\?\.\(\);/);
assert.match(selectionMenu,/openSaveModal\(payload\)/);
assert.match(selectionMenu,/explainSelectedExpression\(payload\)/);

console.log('Phrase Desk UI spacing regression checks passed.');

const setup = indexSource.slice(indexSource.indexOf('function setupSettingsPanel()'), indexSource.indexOf('function setupLanguageControls()'));
assert.match(setup, /translationRow\.removeClass\('pd-two'\)\.insertBefore\(\$\('#pd-profile'\)\.closest\('\.pd-setting-row'\)\)/);
assert.match(setup, /const bilingualRow = \$\('#pd-chat-mode'\)\.closest\('\.pd-setting-row'\)\.removeClass\('pd-two'\)\.addClass\('pd-three'\)/);
assert.match(setup, /\$\('<div>'\)\.append\([\s\S]*?id:'pd-bilingual-bracket'|id:'pd-bilingual-bracket'/);
assert.match(setup, /bracketSelect\s*\)\.appendTo\(bilingualRow\)/);
assert.match(setup, /const languageHelp = \$\('#pd-target-custom'\)\.next\('\.pd-setting-help'\)/);
assert.match(setup, /tokenHelp\s*\)\.insertAfter\(languageHelp\)/);
assert.match(cssSource, /\.pd-three\s*\{[^}]*flex-wrap:wrap !important/);
assert.match(cssSource, /\.pd-three > div\s*\{[^}]*flex:1 1 120px !important/);
for (const field of ['pd-translation-engine', 'pd-chat-max-tokens', 'pd-target-language']) {
  assert.ok(setup.includes("setupBasicInlineHelp('" + field + "'"));
}
assert.match(indexSource, /const first = document\.getElementById\('pd-translation-engine'\)/);
assert.match(cssSource, /@media \(hover: hover\) and \(pointer: fine\)\s*\{\s*#pd-input-translate:not\(\.busy\):hover,\s*#pd-study-open:not\(\.busy\):hover\s*\{\s*font-size: 14px !important/);
assert.match(cssSource, /#pd-input-translate:not\(\.busy\)\.pd-input-pressed,\s*#pd-study-open:not\(\.busy\)\.pd-input-pressed\s*\{\s*font-size: 14px !important/);

const start = indexSource.indexOf("  $(document).off('pointerdown.phraseDeskInputRetranslate')");
const end = indexSource.indexOf("  $(document).off('pointerdown.phraseDeskMessageRetranslate')", start);
assert.ok(start >= 0 && end > start);
const handlers = indexSource.slice(start, end);
const callbacks = {};
const doc = {};
const $ = value => {
  assert.equal(value, doc);
  return { off(){return this;}, on(names, selector, callback) {
    assert.equal(selector, names.startsWith('pointerdown.') ? '#pd-input-translate,#pd-study-open,.pd-selection-bubble' : '#pd-input-translate,#pd-study-open');
    for (const name of names.split(' ')) callbacks[name.split('.')[0]] = callback;
    return this;
  }};
};
$.Event = (type, event) => ({type,...event});
let timers = 0, pending = null, translated = 0, menuOpened = 0;
const longPressed = new WeakSet();
new Function('$','document','setTimeout','clearTimeout','toggleInputTranslation','pdStudyLongPressedButtons','openQuickMenu',
  'let inputLongPressTimer = null, inputLongPressFired = false, inputBusy = false;\n'+handlers)(
  $,doc,fn=>{timers++;pending=fn;return timers;},()=>{pending=null;},()=>{translated++;},longPressed,()=>{menuOpened++;});
function button(id) {
  const values = new Set();
  return {id,isConnected:true,classList:{add:v=>values.add(v),remove:v=>values.delete(v),contains:v=>values.has(v)}};
}
const aa = button('pd-study-open'), globe = button('pd-input-translate');
const touch = {button:0,originalEvent:{pointerType:'touch',isPrimary:true}};
const selectionBubble = button('');
selectionBubble.classList.add('pd-selection-bubble');
let prevented = 0;
callbacks.pointerdown.call(selectionBubble,{...touch,preventDefault(){prevented++;}});
assert.equal(prevented,1,'selection button preserves the range for its action');
assert.equal(timers,0,'selection button must not start a composer hold timer');
callbacks.pointerdown.call(aa,touch);
assert.ok(aa.classList.contains('pd-input-pressed'));
assert.equal(timers,1);
callbacks.pointercancel.call(aa);
assert.ok(!aa.classList.contains('pd-input-pressed'));
assert.equal(pending,null);
assert.equal(menuOpened,0);
callbacks.pointerdown.call(aa,touch); pending();
assert.equal(menuOpened,1,'Aa hold opens the existing quick menu');
assert.ok(longPressed.has(aa));
callbacks.pointerup.call(aa);
assert.ok(!aa.classList.contains('pd-input-pressed'));
callbacks.pointerdown.call(globe,touch);
assert.ok(globe.classList.contains('pd-input-pressed'));
assert.equal(timers,3);
pending();
assert.equal(translated,1);
callbacks.pointerup.call(globe);
assert.ok(!globe.classList.contains('pd-input-pressed'));
assert.equal(pending,null);
callbacks.pointerdown.call(aa,{button:0,originalEvent:{pointerType:'mouse',isPrimary:true}});
assert.ok(!aa.classList.contains('pd-input-pressed'));
assert.equal(timers,4);
assert.ok(!longPressed.has(aa));
callbacks.pointerup.call(aa);
assert.equal(pending,null);
callbacks.pointerdown.call(aa,{button:2,originalEvent:{pointerType:'mouse',isPrimary:true}});
callbacks.pointerdown.call(aa,{button:0,originalEvent:{pointerType:'touch',isPrimary:false}});
assert.equal(timers,4,'ignore secondary buttons and non-primary touch');
assert.match(indexSource,/pdStudyLongPressedButtons\.delete\(study\) && e\.originalEvent\?\.detail > 0\) return;/,'hold must suppress the subsequent preview click');

assert.match(indexSource, /const last = document\.getElementById\('pd-chat-max-tokens'\)\?\.closest\('\.pd-setting-row'\)/);
const inlineHelp = indexSource.slice(indexSource.indexOf('function setupBasicInlineHelp('), indexSource.indexOf('function setupInputTranslationPromptLibrary('));
assert.match(inlineHelp, /heading\.append\(label, button\);\s*help\.insertBefore\(input\);/);
assert.match(setup, /\$\('#pd-target-language'\)\.closest\('\.pd-setting-row'\)\.addClass\('pd-language-pair'\)/);
const helpButton = cssSource.slice(cssSource.indexOf('#phrase-desk-settings .pd-inline-help-toggle {'), cssSource.indexOf('#phrase-desk-settings .pd-inline-help-toggle:hover'));
assert.match(helpButton, /height: 14px !important/);
assert.match(helpButton, /font-size: 11px !important/);
assert.match(cssSource, /\.pd-language-pair > div\s*\{\s*display: contents !important/);
assert.match(cssSource, /\.pd-language-pair\s*\{[^}]*row-gap: 0 !important/);
assert.match(cssSource, /\.pd-language-pair \.pd-language-help\s*\{\s*grid-column: 1 \/ -1;\s*grid-row: 2;/);
for (const id of ['pd-study-language','pd-target-language']) {
  const selector = '#phrase-desk-settings .pd-language-pair #' + id + ' {';
  const start = cssSource.indexOf(selector);
  assert.ok(start >= 0);
  assert.match(cssSource.slice(start, cssSource.indexOf('}',start)), /grid-row: 3;/);
}


// Advanced settings layout: reuse the existing nodes and their bound controls.
assert.match(setup, /const reasoningRow = \$\(\x60<div id="pd-reasoning-setting">[\s\S]*?\.appendTo\(\$\('#pd-show-input-aa'\)\.closest\('\.pd-option-row'\)\)/);
assert.match(setup, /bindInlineSettingsHelp\(reasoningRow\)/);
assert.match(setup, /\$\('#pd-translate-reasoning'\)\.prop\('checked', settings\.translateReasoning\)\.on\('change'/);
assert.match(indexSource, /translateReasoning:\s*false/);
const advanced = indexSource.slice(indexSource.indexOf('function setupAdvancedSettingsGroup()'),indexSource.indexOf('\nfunction ',indexSource.indexOf('function setupAdvancedSettingsGroup()')+20));
assert.match(advanced,/body\.append\(options\);[\s\S]*?for \(const \{ editor, selectorId, row \} of fields\)/);
  assert.match(advanced, /body\.append\(debugPanel\)/);
assert.match(advanced,/setCollapsed\(true\);/);
assert.match(cssSource, /\.pd-advanced-group-body\[hidden\]\s*\{\s*display:\s*none !important;/);
assert.match(setup, /\$\('#phrase-desk-settings \.pd-settings-foot > span'\)\.prop\('hidden', learningMode === 'idle'\)/);
assert.match(setup, /\$\('#pd-clear-chat-cache'\)\.on\('click', clearCurrentChatTranslationCache\)/);
  assert.match(setup, /mountSlothDebugPanel\(/);
assert.match(cssSource, /#phrase-desk-settings #pd-reasoning-setting \.pd-inline-help-heading\s*\{\s*margin:\s*0 !important;/);
