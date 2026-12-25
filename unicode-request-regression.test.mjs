import test from 'node:test';
import vm from 'node:vm';
import { createSlothDebugLog } from './slothDebug.mjs';
import assert from 'node:assert/strict';
import { cleanContextForPrompt, sliceUnicodeReference, wellFormedRequestText } from './pd-safe-utils.js';
import { loadPhraseDesk } from './test-helpers.mjs';

const hasLoneSurrogate = text => /[\uD800-\uDFFF]/u.test(text);

test('UTF-16 reference cuts never separate a valid surrogate pair', () => {
  assert.equal(sliceUnicodeReference('a😀b', 0, 2), 'a');
  assert.equal(sliceUnicodeReference('a😀b', 2), 'b');
  assert.equal(sliceUnicodeReference('a😀b', -2), 'b');
  assert.equal(sliceUnicodeReference('a😀b', 1, 3), '😀');
  assert.equal(sliceUnicodeReference('a😀b', 0, Infinity), 'a😀b');
  assert.equal(sliceUnicodeReference('a😀b', 2, 2), '');
  assert.equal(sliceUnicodeReference('plain text', 2, 6), 'ain ');
});

test('prompt-context cleaning keeps the 2400 UTF-16-unit budget without invalid Unicode', () => {
  const text = 'a'.repeat(2399) + '🗓️' + 'z';
  const legacy = text.slice(0, 2400);
  assert.equal(hasLoneSurrogate(legacy), true);
  const result = cleanContextForPrompt(text);
  assert.equal(result, 'a'.repeat(2399));
  assert.equal(hasLoneSurrogate(result), false);
  assert.equal(cleanContextForPrompt(text, Infinity), text);
  assert.equal(cleanContextForPrompt('hello 😀 world'), 'hello 😀 world');
});

test('head-and-tail clips preserve valid text and never produce a lone surrogate', () => {
  const api = loadPhraseDesk();
  const original = 'a😀b🗓️c𐐷d '.repeat(45);
  for (let budget=1; budget<180; budget++) {
    const clipped = api.clipReferenceText(original, budget);
    assert.ok(clipped.length <= budget, 'budget ' + budget);
    assert.equal(hasLoneSurrogate(clipped), false, 'budget ' + budget);
  }
  assert.equal(api.clipReferenceText('unchanged 😀', 100), 'unchanged 😀');
});

test('actual character and recent-message references never bisect emoji at budget limits', () => {
  const api = loadPhraseDesk();
  const desc = 'a'.repeat(1786) + '😀' + 'z'.repeat(100);
  api.context.characters = [{ data:{description:desc} }];
  const voice = api.currentCharacterVoiceReference();
  assert.equal(voice, 'Description: ' + 'a'.repeat(1786));
  assert.equal(hasLoneSurrogate(voice), false);
  assert.ok(voice.length <= 1800);
  const msg = { mes:'a'.repeat(2393) + '😀' + 'z'.repeat(100), is_user:true, name:'User' };
  const target = { mes:'Hello', name:'Character' };
  api.context.chat = [msg,target];
  const recent = api.contextLines({targetIndex:1,targetMsg:target});
  assert.equal(recent, 'User: ' + 'a'.repeat(2393));
  assert.equal(hasLoneSurrogate(recent), false);
  assert.ok(recent.length <= 2400);
  assert.equal(api.context.characters[0].data.description, desc);
  assert.equal(api.context.chat[0].mes,'a'.repeat(2393) + '😀' + 'z'.repeat(100));
});

test('outbound sanitizer preserves well-formed input and fixes only pre-existing lone surrogates', () => {
  const good = '한글 English 😀 𐐷 🗓️ [u1]text[/u1] <info>\n';
  assert.equal(wellFormedRequestText(good), good);
  assert.equal(wellFormedRequestText('a\uD83Db\uDC00c😀'), 'a\uFFFDb\uFFFDc😀');
  assert.equal(wellFormedRequestText('\uD83D\uDE00'), '😀');
});

test('actual AI request repairs invalid Unicode once, preserves request budget, results and valid prompts', async () => {
  const api = loadPhraseDesk({seed:{profile:'test'}});
  const requests = [];
  const events = [];
  api.sandbox.slothDebug = { record(type, data) { events.push({type,data}); } };
  api.context.ConnectionManagerRequestService = {
    async sendRequest(profile, messages, tokens, options) {
      const content = messages[0].content;
      if (hasLoneSurrogate(content)) throw new Error('Bad Request: invalid_json');
      requests.push({profile, role:messages[0].role, content, tokens, signal:options.signal});
      return {content:'정상 번역 😀'};
    },
  };
  const prompt = 'Text [u1]a😀\uD83D[/u1]';
  const result = await api.callAI(prompt, 8000, {preserveNonEmptyResponse:true,silentFailure:true});
  assert.equal(result, '정상 번역 😀');
  assert.equal(requests.length,1);
  assert.equal(requests[0].profile,'test');
  assert.equal(requests[0].role,'user');
  assert.equal(requests[0].tokens,8000);
  assert.equal(requests[0].content,'Text [u1]a😀\uFFFD[/u1]');
  assert.equal(prompt,'Text [u1]a😀\uD83D[/u1]');
  const warnings = events.filter(e=>e.type==='prompt-unicode-warning');
  assert.equal(warnings.length,1);
  assert.equal(warnings[0].data.invalidCount,1);
  assert.equal(warnings[0].data.isRepairedValid,true);
  const valid = 'Input 𐐷😀';
  assert.equal(await api.callAI(valid,3000,{preserveNonEmptyResponse:true,silentFailure:true}), '정상 번역 😀');
  assert.equal(requests.length,2);
  assert.equal(requests[1].tokens,3000);
  assert.equal(requests[1].content,valid);
  assert.equal(events.filter(e=>e.type==='prompt-unicode-warning').length,1);
  const controller = new AbortController();
  controller.abort();
  assert.equal(await api.callAI(prompt,8000,{signal:controller.signal,silentFailure:true}), '');
  assert.equal(requests.length,2);
});

test('native and legacy request paths preserve complete pairs among adjacent broken units', () => {
  const legacy = vm.runInNewContext('String.prototype.toWellFormed = undefined; (' + wellFormedRequestText + ')');
  for (const repair of [wellFormedRequestText, legacy]) {
    for (const offset of [0, 1, 4095, 8192]) {
      const lead = '海'.repeat(offset);
      const valid = lead + '🪐🚀𐐷' + 'orbit'.repeat(1024);
      assert.equal(repair(valid), valid);
      assert.equal(repair(lead + '\uDC00\uD800🪐\uDFFF🚀\uD800'), lead + '��🪐�🚀�');
    }
  }
});

test('failed requests report only known provider codes, repair state and the requested limit', async () => {
  const api = loadPhraseDesk({seed:{profile:'test'}});
  const log = createSlothDebugLog('example','1.0');
  api.sandbox.slothDebug = log;
  let calls = 0;
  api.context.ConnectionManagerRequestService = {
    async sendRequest() {
      calls++;
      const error = new Error('private details');
      error.response = {status:400, data:{error:{code:'context_length_exceeded', message:'private body'}}};
      throw error;
    },
  };
  await api.callAI('private text\uD800', 2048, {silentFailure:true});
  assert.equal(calls, 1);
  const {data} = log.get().at(-1);
  assert.equal(data.statusCode, 400);
  assert.equal(data.errorCode, 'context_length_exceeded');
  assert.equal(data.hasUnicodeRepair, true);
  assert.equal(data.requestedOutputTokens, 2048);
  assert.doesNotMatch(log.dump(), /private/);
});

test('reference damage is isolated from source, markup, custom rules and other languages', async () => {
  for (const section of ['context','character','register']) {
    const api = loadPhraseDesk({seed:{profile:'test', targetLanguage:'ko'}});
    const text = '**Salut** 👩🏽‍🚀 e\u0301 𠮷 こんにちは\n<infoblock>🧭 North</infoblock>';
    const bad = 'old\uD800 note';
    const msg = {name:'Sky',mes:text};
    api.context.chat = [{name:'Sky',mes:section==='context'?bad:'hi'},msg];
    api.context.characters = [{data:{scenario:section==='character'?bad:'garden'}}];
    api.settings.characterPrompts = {[api.currentCharPromptKey()]:'Keep Sky as Sky'};
    const refs = {targetMsg:msg, targetIndex:1, voiceReference:api.currentCharacterVoiceReference(),
      recentContext:api.contextLines({targetIndex:1}), registerReference:section==='register'?bad:''};
    const prompt = api.buildPrompt(text,'canonical',refs);
    const log = createSlothDebugLog('example','1.0');
    api.sandbox.slothDebug = log;
    let sent;
    api.context.ConnectionManagerRequestService = {async sendRequest(_,messages){
      sent=messages[0].content;
      return {content:'ok'};
    }};
    await api.callAI(prompt,4096,{sourceText:text,references:refs});
    assert.equal(sent,prompt.replace(bad,'old� note'));
    assert.ok(sent.includes(text) && sent.includes('Keep Sky as Sky'));
    assert.equal(log.get()[0].data[section+'InvalidCount'],1);
    assert.ok(prompt.includes(bad));
    assert.doesNotMatch(log.dump(), /Sky|Salut|garden/);
  }
});

test('a generic rejection does not imply a JSON or Unicode error', () => {
  const api=loadPhraseDesk();
  const error=new Error('API request failed',{cause:new Error('Bad Request')});
  assert.match(api.requestFailureText(error),/^HTTP 400/);
  assert.doesNotMatch(api.requestFailureText(error),/JSON|유니코드/);
  assert.match(api.requestFailureText(Object.assign(error,{code:'invalid_json'})),/JSON/);
});

test('language and quoted selection budgets stop before a split pair', () => {
  const api = loadPhraseDesk();
  const edge = n => 'm'.repeat(n - 1) + '🦜';
  assert.equal(api.sandbox.resolveLanguage('custom','en',edge(80)).name,'m'.repeat(79));
  assert.equal(api.sentenceForPhrase(edge(320),'m'),'m'.repeat(319));
  const prompt = api.buildSelectionExplainPrompt({text:edge(500),context:edge(320),source:edge(100)});
  assert.doesNotMatch(prompt,/\\u[dD][89a-fA-F]/);
});
