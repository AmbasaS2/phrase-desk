import assert from 'node:assert/strict';
import test from 'node:test';
import { loadPhraseDesk } from './test-helpers.mjs';
import { cleanContextForPrompt } from './pd-safe-utils.js';

const msg = (name, mes, is_user = false, id = name) => ({ name, mes, is_user, id });
function legacyVoice(data) {
  return cleanContextForPrompt([
    ['Description', data.description],
    ['Personality', data.personality],
    ['Scenario', data.scenario],
    ['Dialogue examples', data.mes_example || data.message_example || data.example_dialogue],
  ].map(([label,value]) => [label,cleanContextForPrompt(String(value || '')).trim()])
   .filter(([,value]) => value).map(([label,value]) => label + ': ' + value).join('\n\n')).slice(0,1800).trim();
}
function legacyRecent(api, end = api.context.chat.length) {
  return cleanContextForPrompt(api.context.chat.slice(Math.max(0,end-3),end).filter(m=>m?.mes)
    .map(m=>[m.is_user ? api.context.name1 : api.noteSource(null,m), api.promptContextSourceFromMsg(m)])
    .filter(([,source])=>source).map(([who,source])=>who+': '+source).join('\n'));
}
const fill=(n)=>'Unremarkable scenery. '.repeat(n);

test('short and description-only references preserve the legacy result exactly',()=>{
  const api=loadPhraseDesk();
  const data={description:'  A dry officer.  ',personality:'Reserved.',scenario:'On watch.',message_example:'"Yes, Captain."'};
  api.context.characters=[{data}];
  api.context.chat=[msg('Alice','Earlier.'),msg('User','My reply.',true),msg('Bob','<infoblock>Place: London</infoblock>\nAnother reply.')];
  assert.equal(api.currentCharacterVoiceReference(),legacyVoice(data));
  assert.equal(api.contextLines(),legacyRecent(api));
  data.description=fill(170);data.personality='';data.scenario='';data.message_example='';
  assert.equal(api.currentCharacterVoiceReference(),legacyVoice(data));
  api.context.characters=[{}];assert.equal(api.currentCharacterVoiceReference(),'');
  api.context.chat=[];assert.equal(api.contextLines(),'');
});

test('same 1800-character budget redistributes space to present character fields',()=>{
  const api=loadPhraseDesk();
  const data={description:'A British officer. '+fill(38)+' BLACKGLASS is a ledger. '+fill(110),personality:'Dry but respectful.',scenario:'Raven is the witness.',mes_example:'"Yes, Captain."'};
  api.context.characters=[{data},{data:{description:'A different character.'}}];
  const ref=api.currentCharacterVoiceReference();
  assert.ok(ref.length<=1800);
  for(const text of ['A British officer.','BLACKGLASS is a ledger.','Personality: Dry but respectful.','Scenario: Raven is the witness.','Dialogue examples: "Yes, Captain."']) assert.ok(ref.includes(text),text);
  assert.ok(!legacyVoice(data).includes('Personality:'));
  api.context.characterId=1;assert.equal(api.currentCharacterVoiceReference(),'Description: A different character.');
  api.context.characterId=0;data.personality='';data.scenario='';data.mes_example='Example start. '+fill(140)+' Example end.';
  const sparse=api.currentCharacterVoiceReference();
  assert.ok(sparse.length<=1800);assert.match(sparse,/Description: A British officer/);
  assert.match(sparse,/Dialogue examples: Example start[\s\S]*Example end/);
  assert.doesNotMatch(sparse,/Personality:|Scenario:/);
});

test('recent user is kept whole when it fits, newest other message takes remaining space, and order is chronological',()=>{
  const api=loadPhraseDesk();
  api.context.name1='Winter';
  const user=msg('Winter','FIRST USER '+fill(41)+' BLUE IS MINE, RED IS YOURS. '+fill(41)+' LAST USER',true,'u');
  const latest=msg('Neris','LATEST BEGIN '+fill(160)+' LATEST END',false,'n');
  const target=msg('Arden','DO NOT INCLUDE TARGET',false,'t');
  api.context.chat=[msg('Hidden','OUTSIDE LAST THREE'),msg('Arden',fill(160)+' OLD'),user,latest,target,msg('Future','DO NOT INCLUDE FUTURE')];
  const ctx=api.contextLines({targetIndex:4,targetMsg:target});
  assert.ok(ctx.length<=2400);
  assert.ok(ctx.includes('Winter: '+api.promptContextSourceFromMsg(user)));
  assert.match(ctx,/Neris: LATEST BEGIN[\s\S]*LATEST END/);
  assert.ok(ctx.indexOf('Winter:')<ctx.indexOf('Neris:'));
  assert.doesNotMatch(ctx,/OUTSIDE LAST THREE|DO NOT INCLUDE TARGET|DO NOT INCLUDE FUTURE/);
  assert.equal(api.contextLines({targetMsg:{...target}}),ctx);
  assert.equal(api.contextLines({targetMsg:{id:'missing',mes:'not found'}}),'');
  assert.equal(api.contextLines({targetIndex:0,targetMsg:api.context.chat[0]}),'');
});

test('a user message that exceeds the total budget retains the exact legacy result',()=>{
  const api=loadPhraseDesk();
  api.context.chat=[msg('Arden','Old line.'),msg('User','USER START '+fill(160)+' USER END',true),msg('Neris','Newest line.')];
  assert.equal(api.contextLines(),legacyRecent(api));
});

test('with no user in the window, favor the most recent actual speaker without adding messages',()=>{
  const api=loadPhraseDesk();
  api.context.chat=[msg('Gone','OUTSIDE WINDOW'),msg('Arden',fill(200)+' OLD'),msg('Neris','Middle line.'),msg('Mara','LATEST BEGIN '+fill(160)+' LATEST END')];
  const ctx=api.contextLines();
  assert.ok(ctx.length<=2400);assert.match(ctx,/Mara: LATEST BEGIN[\s\S]*LATEST END/);
  assert.doesNotMatch(ctx,/OUTSIDE WINDOW|OLD/);
});

test('default and custom output contracts, input prompts and settings remain unchanged',()=>{
  for(const seed of [
    {targetLanguage:'ko',studyLanguage:'en'},
    {targetLanguage:'ja',studyLanguage:'en',translationPrompt:'CUSTOM {{target_language}}',translationPromptVersion:1,translationPresets:[{id:'custom',name:'My style',text:'CUSTOM {{target_language}}'}],activeTranslationPresetId:'custom',translationPresetVersion:1},
  ]){
    const api=loadPhraseDesk({seed});
    const data={description:fill(160),personality:'Quiet.',scenario:'A witness.',mes_example:'"Certainly."'};
    api.context.characters=[{data}];
    const target=msg('Character','"A report." <infoblock>[Location: London]</infoblock>',false,'target');
    api.context.chat=[msg('Character',fill(160)),msg('User','A request.',true),msg('Character','Newest answer.'),target];
    const plan=api.createCanonicalTranslationPlan(target.mes);
    const meta={targetIndex:3,targetMsg:target,canonicalUnitCount:plan.items.length};
    const settings=JSON.stringify(api.settings);
    const input=api.buildInputTranslationPrompt('안녕.');
    const before=api.buildPrompt(plan.promptSource,'canonical',{...meta,voiceReference:legacyVoice(data),recentContext:legacyRecent(api,3)});
    const after=api.buildPrompt(plan.promptSource,'canonical',meta);
    const referenceStart='Current character reference';
    const contract='Phrase Desk mandatory output contract:';
    assert.equal(after.slice(0,after.indexOf(referenceStart)),before.slice(0,before.indexOf(referenceStart)));
    assert.equal(after.slice(after.indexOf(contract)),before.slice(before.indexOf(contract)));
    assert.match(after,/Scenario: A witness/);
    assert.match(after,/User: A request/);
    assert.equal(api.buildInputTranslationPrompt('안녕.'),input);
    assert.equal(JSON.stringify(api.settings),settings);
  }
});
