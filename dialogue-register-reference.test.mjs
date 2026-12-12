import assert from 'node:assert/strict';
import test from 'node:test';
import { loadPhraseDesk } from './test-helpers.mjs';

function cached(api, source, translation, { name = 'Friend', quoted = true } = {}) {
  const start = quoted ? 1 : 0, end = quoted ? source.length - 1 : source.length;
  const hash = api.hash(source);
  const record = {
    schema:1, complete:true, partial:false, engine:'profile',
    targetLanguage:'ko', targetCode:'ko', source, sourceHash:hash,
    plainKorean:quoted ? '"' + translation + '"' : translation,
    groups:{ quote:quoted ? [{id:0}] : [] },
    units:[{ quoteId:quoted ? 0 : -1, start, end, sourceText:source.slice(start,end), ko:translation }],
  };
  const state = { original:source, originalHash:hash, canonical:record };
  const root = { activeKey:hash, variants:{[hash]:state} };
  return { name, mes:source, extra:{phraseDesk:root} };
}

test('chat prompt keeps original references and adds only recent matched Korean register samples', () => {
  const api = loadPhraseDesk();
  const older = cached(api, '"A long time ago."', '아주 옛날에.');
  const one = cached(api, '"Hey, what are you doing?"', '야, 뭐 해?');
  const two = cached(api, 'Just hanging out.', '그냥 놀고 있어.', {quoted:false, name:'User'});
  two.is_user = true;
  const target = cached(api, '"Want to grab lunch?"', '점심 드시겠어요?');
  const future = cached(api, '"See you tomorrow."', '내일 봐.');
  api.context.chat = [older, {mes:'No translation yet.',name:'Friend'}, one, two, target, future];
  const meta = { targetIndex:4, targetMsg:target };
  const rows = [];
  const original = api.contextLines(meta, rows);
  assert.equal(original, api.contextLines(meta));
  assert.equal(rows.length, 3);
  const before = JSON.stringify(api.context.chat);
  const registerReference = api.previousRegisterReference(rows);
  assert.match(registerReference, /야, 뭐 해\?/);
  assert.match(registerReference, /그냥 놀고 있어\./);
  assert.doesNotMatch(registerReference, /아주 옛날|점심 드시겠|내일 봐/);
  assert.ok(registerReference.length <= 720);
  const prompt = api.buildPrompt('New message.', 'canonical', {...meta,recentContext:original,registerReference});
  assert.ok(prompt.includes(original));
  assert.ok(prompt.includes(registerReference));
  assert.match(prompt, /never copy a prior mistranslation/);
  assert.match(prompt, /current source, character evidence, or user rules/);
  assert.equal(JSON.stringify(api.context.chat), before);
});

test('register evidence never uses stale swipes, partial/Google results, or another target language', () => {
  const api = loadPhraseDesk();
  const source = '"Are you coming?"';
  const msg = cached(api, source, '올 거야?');
  const state = msg.extra.phraseDesk.variants[api.hash(source)];
  const record = state.canonical;
  const rows = [{msg,source,who:'Friend'}];
  assert.match(api.previousRegisterReference(rows), /올 거야/);
  assert.equal(api.previousRegisterReference([{...rows[0],source:'"A different swipe."'}]), '');
  assert.equal(api.previousRegisterReference(rows,{code:'ja',key:'ja'}), '');
  record.partial = true;
  assert.equal(api.previousRegisterReference(rows), '');
  record.partial = false;
  record.complete = false;
  assert.equal(api.previousRegisterReference(rows), '');
  record.complete = true;
  record.engine = 'google';
  assert.equal(api.previousRegisterReference(rows), '');
  record.engine = 'profile';
  record.sourceHash = 'stale';
  assert.equal(api.previousRegisterReference(rows), '');
  record.sourceHash = api.hash(source);
  record.units[0].sourceText = 'different source';
  assert.equal(api.previousRegisterReference(rows), '');
  record.units[0].sourceText = source.slice(1,-1);
  delete record.source;
  record.pdSharedSource = true;
  const snapshot = JSON.stringify(msg);
  assert.match(api.previousRegisterReference(rows), /올 거야/);
  assert.equal(JSON.stringify(msg),snapshot);
});

test('only speech units from quoted passages are used, and reference length stays bounded', () => {
  const api = loadPhraseDesk();
  const source = '"Hey." ' + 'Narration only. '.repeat(30);
  const msg = cached(api, source, '안녕.');
  const record = msg.extra.phraseDesk.variants[api.hash(source)].canonical;
  record.units = [
    { quoteId:0, start:1, end:5, sourceText:'Hey.', ko:'안녕.' },
    { quoteId:-1, start:7, end:22, sourceText:source.slice(7,22), ko:'나레이션 전용.' },
  ];
  const rows = [{msg,source,who:'Friend'}];
  const evidence = api.previousRegisterReference(rows);
  assert.match(evidence, /안녕/);
  assert.doesNotMatch(evidence, /나레이션 전용/);
  const repeated = Array.from({length:3}, (_,i) => {
    const text = '"' + ('Are you there? '.repeat(25)).trim() + '"';
    return {msg:cached(api,text,'거기 있어? '.repeat(80)),source:text,who:'Friend '+i};
  });
  assert.ok(api.previousRegisterReference(repeated).length <= 720);
});

test('default Korean dialogue rules work even when no previous translation exists', () => {
  const api = loadPhraseDesk();
  const source = 'Andrew turned to his friend Claude. "What if she does not come back?"';
  const prompt = api.buildPrompt(source, 'canonical', {recentContext:'',voiceReference:'',registerReference:''});
  assert.match(prompt, /actual speaker and addressee of each utterance/);
  assert.match(prompt, /familiar peers normally use banmal/);
  assert.match(prompt, /do not assume that every student is a close friend/);
  assert.match(prompt, /do not automatically extend politeness toward a stranger/);
  assert.match(prompt, /fear, embarrassment or emotional intensity alone do not require Korean honorific endings/);
  assert.match(prompt, /안 돌아오면 어떡해\?/);
  assert.match(prompt, /natural and consistent within an utterance/);
  assert.doesNotMatch(prompt, /Earlier Korean translation excerpts/);
  assert.ok(prompt.includes(source));
});

test('custom style and explicit character preferences are not silently replaced', () => {
  const api = loadPhraseDesk({seed:{
    translationPresetVersion:1,
    activeTranslationPresetId:'custom-1',
    translationPresets:[{id:'custom-1',name:'Custom',text:'CUSTOM STYLE: use polite dialogue.'}],
  }});
  const prompt = api.buildPrompt('Hello.', 'canonical', {recentContext:'',voiceReference:'',registerReference:''});
  assert.ok(prompt.startsWith('CUSTOM STYLE: use polite dialogue.'));
  assert.doesNotMatch(prompt, /familiar peers normally use banmal/);
});
