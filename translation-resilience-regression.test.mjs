import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPhraseDesk, cannedCanonical } from './test-helpers.mjs';

const english = ['Mira opened the door.','She set down the cup.','A bird flew past.','The lantern flickered.','She heard a bell.','The gate slammed shut.','Night fell.','Mira lit a candle.','The room grew warm.'];
const korean = ['미라가 문을 열었다.','그녀가 컵을 내려놓았다.','새가 지나갔다.','등불이 깜박였다.','그녀는 종소리를 들었다.','문이 쾅 닫혔다.','밤이 되었다.','미라가 촛불을 켰다.','방이 따뜻해졌다.'];
const newApi = (seed={}) => loadPhraseDesk({seed:{profile:'test',targetLanguage:'ko',studyLanguage:'en',chatMode:'full',...seed}});
const plain = value => JSON.parse(JSON.stringify(value));

test('one outside-prose or repetition defect does not discard eight verified units', () => {
  const api = newApi();
  const {plan,output}=cannedCanonical(api,english.join('\n\n'),korean);
  for(const raw of [output+' 추가 문장.',output.replace(korean[4],'아'.repeat(200)),output.replace(plan.items[4].closeMarker,plan.items[4].closeMarker+' 설명 추가.')]){
    const record=api.parseCanonicalTranslationResult(raw,plan,'profile');
    assert.equal(record.recoveredUnits,8);
    assert.equal(record.fallbackAnchors.length,8);
    assert.ok(api.canonicalRecordValid(record,plan.source));
    const before=plain(record);
    for(const style of ['side_sentence','below_sentence','by_line','by_paragraph']){
      const key='full:'+style;
      assert.equal(api.canonicalPartialFullGroups(record,style).length,8);
      assert.equal(api.bilingualTranslationCandidates(record,'square',key).size,8);
      const visible=api.renderCanonicalTranslation(record,key);
      for(const item of english) assert.ok(visible.includes(item),item);
      assert.doesNotMatch(visible,/\[\[\/?PDU-|PD_FMT_/);
    }
    assert.deepEqual(plain(record),before);
  }
});

test('one mismatching fallback anchor leaves the other seven exact pairs', () => {
  const api=newApi();
  const {plan,output}=cannedCanonical(api,english.join('\n\n'),korean);
  const missing=plan.items[4];
  const record=api.parseCanonicalTranslationResult(output.replace(missing.openMarker,'').replace(missing.closeMarker,'').replace(korean[2],'**'+korean[2]+'**'),plan,'profile');
  assert.equal(record.recoveredUnits,8);
  assert.equal(record.fallbackAnchors.length,7);
  assert.ok(api.canonicalRecordValid(record,plan.source));
  assert.equal(api.canonicalPartialFullGroups(record,'by_paragraph').length,7);
  assert.ok(api.renderCanonicalTranslation(record,'full:by_paragraph').includes('**'+korean[2]+'**'));
  for(const text of korean) assert.ok(api.renderCanonicalTranslation(record,'full:by_paragraph').includes(text),text);
});

test('refusal-like dialogue in the composer is retained from the first actual response',async()=>{
  const api=newApi();
  let requests=0;
  api.context.ConnectionManagerRequestService={async sendRequest(){requests++;return {content:"I can't fulfill your request."};}};
  assert.equal(await api.translateInputToEnglish('네 요청은 들어줄 수 없어.'),"I can't fulfill your request.");
  assert.equal(requests,1);
});

function splitFixture(api, count=3) {
  const source=english.slice(0,count).join('\n\n');
  const plan=api.createCanonicalTranslationPlan(source);
  const chunks=plan.items.map((item,index)=>{
    const start=index ? plan.promptSource.indexOf(item.openMarker) : 0;
    const end=index+1<plan.items.length?plan.promptSource.indexOf(plan.items[index+1].openMarker):plan.promptSource.length;
    return {text:plan.promptSource.slice(start,end),unitCount:1};
  });
  const outputs=chunks.map((chunk,index)=>chunk.text.replace(plan.items[index].promptText,korean[index]));
  api.sandbox.splitCanonicalAIInput=()=>chunks;
  const msg={name:'Mira',mes:source,extra:{}};
  api.context.chat=[msg]; api.context.chatId='resilience';
  return {source,plan,chunks,outputs,msg,payload:{idx:0,msg,source:'Mira'}};
}

test('all failed split requests never cache the untranslated original as a successful translation',async()=>{
  const api=newApi();
  const {msg,payload,source}=splitFixture(api);
  let requests=0;
  api.context.ConnectionManagerRequestService={async sendRequest(){requests++;return {content:''};}};
  const result=await api.translateMessagePayload(payload,false,{silent:true});
  assert.equal(result.status,'failed');
  assert.equal(requests,3);
  assert.equal(msg.mes,source);
  assert.equal(msg.extra.display_text,undefined);
  const state=msg.extra.phraseDesk?.variants?.[api.hash(source)];
  assert.ok(!state?.canonical);
});

test('one failed split request keeps two exact pairs and the missing original, without retry',async()=>{
  const api=newApi();
  const {msg,payload,source,outputs}=splitFixture(api);
  let requests=0;
  api.context.ConnectionManagerRequestService={async sendRequest(){const i=requests++;return {content:i===1?'':outputs[i]};}};
  const outcome=await api.translateMessagePayload(payload,false,{silent:true});
  assert.equal(outcome.status,'processed');
  assert.equal(outcome.reason,'partial');
  assert.equal(requests,3);
  const state=msg.extra.phraseDesk.variants[api.hash(source)];
  const record=api.canonicalForLanguage(state,api.translationCacheKey('full'));
  assert.equal(record.recoveredUnits,2);
  assert.equal(record.missingUnits,1);
  assert.ok(record.plainKorean.includes(english[1]));
  assert.ok(msg.extra.display_text.includes(english[0]+' ['+korean[0]+']'));
  assert.ok(msg.extra.display_text.includes(english[2]+' ['+korean[2]+']'));
  assert.equal(msg.mes,source);
  assert.equal((await api.translateMessagePayload(payload,false,{auto:true,silent:true})).reason,'shown');
  assert.equal(requests,3);
});

test('Google empty/direct errors use route fallback locally and all-route failure keeps other chunks',async()=>{
  const api=newApi({translationEngine:'google'});
  api.sandbox.setTimeout=fn=>{queueMicrotask(fn);return 0;};
  api.sandbox.splitGoogleChunks=()=>[{text:'one',separator:'\n\n'},{text:'two',separator:'\n\n'},{text:'three',separator:''}];
  const direct=[],route=[];
  api.sandbox.translateViaGoogleDirectOnce=async text=>{direct.push(text);if(text==='one')return '하나';if(text==='two')return '';throw Error('network');};
  api.sandbox.translateViaGoogleRouteOnce=async text=>{route.push(text);if(text==='three')return '셋';throw Error('route');};
  const progress={};
  assert.equal(await api.translateViaGoogleSimple('one\n\ntwo\n\nthree','ko',null,progress),'하나\n\ntwo\n\n셋');
  assert.deepEqual([progress.succeeded,progress.failed],[2,1]);
  assert.deepEqual(direct,['one','two','three']);
  assert.deepEqual(route,['two','three']);
  api.sandbox.translateViaGoogleDirectOnce=async()=> '';
  api.sandbox.translateViaGoogleRouteOnce=async()=> '';
  assert.equal(await api.translateViaGoogleSimple('one\n\ntwo\n\nthree','ko',null,progress),'');
  assert.deepEqual([progress.succeeded,progress.failed],[0,3]);
});

test('dialogue fallback keeps unmatched original quotes without inventing a counterpart',()=>{
  const api=newApi();
  const {plan,output}=cannedCanonical(api,'She whispered. “Tell me.” He replied. “Not now.”',['그녀가 속삭였다.','말해 줘.','그가 대답했다.','지금은 안 돼.']);
  const missing=plan.items.at(-1);
  const record=api.parseCanonicalTranslationResult(output.replace(missing.openMarker,'').replace(missing.closeMarker,''),plan,'profile');
  const shown=api.renderCanonicalTranslation(record,'dialogue');
  assert.match(shown,/"Tell me\. \[말해 줘\.\]"/);
  assert.match(shown,/"지금은 안 돼\."/);
  assert.ok(shown.endsWith('“Not now.”'));
  assert.doesNotMatch(shown,/Not now\. \[/);
  const unaligned=api.parseCanonicalTranslationResult('그녀가 속삭였다. "말해 줘." 그가 대답했다. "지금은 안 돼."',plan,'profile');
  const separated=api.renderCanonicalTranslation(unaligned,'dialogue');
  assert.match(separated,/---\n\n“Tell me\.”\n\n“Not now\.”$/);
  assert.doesNotMatch(separated,/She whispered|He replied/);
});

test('proper names and exact numeric machine labels are not rejected solely for lacking target script',()=>{
  const api=newApi();
  for(const name of ['Draco!','Slytherin.','HTTP 404','UTC: 12:30']){
    assert.ok(api.canonicalUnitTranslationUsable(name,name),name);
  }
  assert.equal(api.canonicalUnitTranslationUsable('She opened the door.','She opened the door.'),false);
  assert.equal(api.canonicalUnitTranslationUsable('HTTP 404','HTTP 500'),false);
});

test('separated info keeps translated field values and exactly one live status panel',()=>{
  const api=newApi();
  const source='Rain fell.\n\n<infoblock>\n[Energy: very tired]\n[Location: Great Hall]\n</infoblock>';
  const {record}=cannedCanonical(api,source,['비가 내렸다.','아주 피곤함','대연회장']);
  assert.equal(record.complete,true);
  const shown=api.renderCanonicalTranslation(record,'full:separate');
  assert.match(shown,/아주 피곤함/);
  assert.match(shown,/대연회장/);
  assert.equal(shown.split('<infoblock>').length,2);
  assert.ok(shown.endsWith(source));
});

test('batch ignores foreign display and recognizes only the current exact Phrase Desk view',()=>{
  const api=newApi({chatMode:'ko'});
  const source=english[0],{record}=cannedCanonical(api,source,[korean[0]]);
  const key=api.hash(source), mode=api.translationCacheKey('ko');
  const state={original:source,originalHash:key,showing:true,activeMode:mode,canonical:record};
  const msg={mes:source,extra:{display_text:'Foreign display',phraseDesk:{activeKey:key,variants:{[key]:state}}}};
  const payload={msg,idx:0};
  api.context.chat=[msg];
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payload),false);
  api.pdSetDisplay(msg.extra,korean[0]);
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payload),true);
  api.settings.chatMode='full';
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payload),false);
});

test('mounted stale cache uses current display mode without network, save, or foreign overwrite',()=>{
  const api=newApi({chatMode:'full'});
  const source=english[0],{record}=cannedCanonical(api,source,[korean[0]]);
  const key=api.hash(source), oldMode=api.translationCacheKey('ko');
  const state={original:source,originalHash:key,showing:true,activeMode:oldMode,canonical:record};
  const msg={mes:source,extra:{phraseDesk:{activeKey:key,activeMode:oldMode,variants:{[key]:state},showing:true}}};
  api.context.chat=[msg];
  api.pdSetDisplay(msg.extra,korean[0]);
  let html='', saves=0;
  api.context.saveChatDebounced=()=>saves++;
  api.sandbox.pdTextElementForRenderedMessage=()=>({length:1,html:value=>html=value});
  api.sandbox.renderMessageHtml=value=>value;
  api.sandbox.noteSource=()=> 'Mira';
  api.sandbox.schedulePhraseDeskRenderDecoration=()=>{};
  const mes={getAttribute:name=>name==='mesid'?'0':null,querySelector:()=>null};
  assert.equal(api.pdMountedProjectionNeedsRefresh(mes),true);
  assert.equal(api.pdReconcileMountedProjection(mes),true);
  assert.equal(html,source+' ['+korean[0]+']');
  assert.equal(msg.mes,source);
  assert.equal(state.activeMode,api.translationCacheKey('full'));
  assert.equal(api.pdMountedProjectionNeedsRefresh(mes),false);
  assert.equal(saves,0);
  api.settings.chatMode='ko';
  msg.extra.display_text='Foreign display';
  assert.equal(api.pdMountedProjectionNeedsRefresh(mes),false);
  assert.equal(api.pdReconcileMountedProjection(mes),false);
  assert.equal(msg.extra.display_text,'Foreign display');
});
