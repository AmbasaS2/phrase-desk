import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPhraseDesk, cannedCanonical } from './test-helpers.mjs';

const english = ['Mira opened the door.','She set down the cup.','A bird flew past.','The lantern flickered.','She heard a bell.','The gate slammed shut.','Night fell.','Mira lit a candle.','The room grew warm.'];
const korean = ['미라가 문을 열었다.','그녀가 컵을 내려놓았다.','새가 지나갔다.','등불이 깜박였다.','그녀는 종소리를 들었다.','문이 쾅 닫혔다.','밤이 되었다.','미라가 촛불을 켰다.','방이 따뜻해졌다.'];
const newApi = (seed={}) => loadPhraseDesk({seed:{profile:'test',targetLanguage:'ko',studyLanguage:'en',chatMode:'full',...seed}});
const plain = value => JSON.parse(JSON.stringify(value));

test('one outside-prose defect does not discard eight verified units', () => {
  const api = newApi();
  const {plan,output}=cannedCanonical(api,english.join('\n\n'),korean);
  for(const raw of [output+' 추가 문장.',output.replace(plan.items[4].closeMarker,plan.items[4].closeMarker+' 설명 추가.')]){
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

test('dialogue fallback keeps unmatched translations in place without appending original quotes',()=>{
  const api=newApi();
  const {plan,output}=cannedCanonical(api,'She whispered. “Tell me.” He replied. “Not now.”',['그녀가 속삭였다.','말해 줘.','그가 대답했다.','지금은 안 돼.']);
  const missing=plan.items.at(-1);
  const record=api.parseCanonicalTranslationResult(output.replace(missing.openMarker,'').replace(missing.closeMarker,''),plan,'profile');
  const shown=api.renderCanonicalTranslation(record,'dialogue');
  assert.match(shown,/"Tell me\. \[말해 줘\.\]"/);
  assert.match(shown,/"지금은 안 돼\."/);
  assert.doesNotMatch(shown,/Not now\.|---/);
  assert.doesNotMatch(shown,/Not now\. \[/);
  const unaligned=api.parseCanonicalTranslationResult('그녀가 속삭였다. "말해 줘." 그가 대답했다. "지금은 안 돼."',plan,'profile');
  const displayed=api.renderCanonicalTranslation(unaligned,'dialogue');
  assert.equal(displayed,'그녀가 속삭였다. "말해 줘." 그가 대답했다. "지금은 안 돼."');
  assert.equal(unaligned.source,plan.source);
  assert.equal(api.renderCanonicalTranslation(unaligned,'full:separate'),displayed+'\n\n---\n\n'+plan.source);
});

test('cached incomplete dialogue projection refreshes once without a request or source mutation',()=>{
  const api=newApi({chatMode:'dialogue'});
  const source='She whispered. “Tell me.” He replied. “Not now.”';
  const {plan,output}=cannedCanonical(api,source,['그녀가 속삭였다.','말해 줘.','그가 대답했다.','지금은 안 돼.']);
  const missing=plan.items.at(-1);
  const partial=api.parseCanonicalTranslationResult(output.replace(missing.openMarker,'').replace(missing.closeMarker,''),plan,'profile');
  const unaligned=api.parseCanonicalTranslationResult('그녀가 속삭였다. "말해 줘." 그가 대답했다. "지금은 안 돼."',plan,'profile');
  for(const record of [partial,unaligned]){
    const key=api.hash(source), mode=api.translationCacheKey('dialogue');
    const state={original:source,originalHash:key,showing:true,activeMode:mode,canonical:record};
    const msg={mes:source,extra:{phraseDesk:{activeKey:key,activeMode:mode,variants:{[key]:state},showing:true}}};
    api.context.chat=[msg];
    const expected=api.displayTranslationText(api.renderCanonicalTranslation(record,mode),mode);
    api.pdSetDisplay(msg.extra,expected+'\n\n---\n\n“Not now.”');
    msg.extra.phraseDeskDisplayProjection=3;
    let html='', requests=0;
    api.context.ConnectionManagerRequestService={async sendRequest(){requests++;throw Error('unexpected request');}};
    api.sandbox.pdTextElementForRenderedMessage=()=>({length:1,html:value=>html=value});
    api.sandbox.renderMessageHtml=value=>value;
    api.sandbox.noteSource=()=> 'Mira';
    api.sandbox.schedulePhraseDeskRenderDecoration=()=>{};
    const mes={getAttribute:name=>name==='mesid'?'0':null,querySelector:()=>null};
    const before=plain(record);
    assert.equal(api.pdMountedProjectionNeedsRefresh(mes),true);
    assert.equal(api.pdReconcileMountedProjection(mes),true);
    assert.equal(html,expected);
    assert.equal(msg.extra.display_text,expected);
    assert.equal(msg.mes,source);
    assert.deepEqual(plain(record),before);
    assert.equal(api.pdMountedProjectionNeedsRefresh(mes),false);
    assert.equal(requests,0);
    // Other modes' projection 3 already has the correct representation.
    api.settings.chatMode='full';
    const full=api.translationCacheKey('full');
    state.activeMode=full; msg.extra.phraseDesk.activeMode=full;
    api.pdSetDisplay(msg.extra,api.renderCanonicalTranslation(record,full));
    msg.extra.phraseDeskDisplayProjection=3;
    assert.equal(api.pdMountedProjectionNeedsRefresh(mes),false);
    api.settings.chatMode='dialogue';
  }
});
test('language and repetition diagnostics never disqualify a structurally matched translation',()=>{
  const api=newApi();
  for(const name of ['Draco!','Slytherin.','HTTP 404','UTC: 12:30','iPhone 15','eBay','Dr. Watson']){
    const source='Mira smiled.\n\n'+name+'\n\nShe waited.';
    const {record}=cannedCanonical(api,source,['미라가 미소 지었다.',name,'그녀가 기다렸다.']);
    assert.equal(record.complete,true,name);
    assert.ok(api.canonicalRecordValid(record,source),name);
    assert.ok(api.renderCanonicalTranslation(record,'full:side_sentence').includes(name),name);
  }
  const source=english.join('\n\n');
  const repeated='아'.repeat(200);
  const {record}=cannedCanonical(api,source,korean.map((value,i)=>i===4?repeated:value));
  assert.equal(record.complete,true);
  assert.equal(record.recoveredUnits,9);
  assert.ok(api.renderCanonicalTranslation(record,'ko').includes(repeated));
  assert.ok(api.canonicalRecordValid(record,source));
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
  delete msg.extra.phraseDeskDisplayHash;
  // Legacy detection is cheap; the deferred reconciliation still checks ownership.
  assert.equal(api.pdMountedProjectionNeedsRefresh(mes),true);
  assert.equal(api.pdReconcileMountedProjection(mes),false);
  assert.equal(msg.extra.display_text,'Foreign display');
});


test('one damaged persisted anchor does not invalidate the other exact pairs or rewrite the record',()=>{
  const api=newApi();
  const {plan,output}=cannedCanonical(api,english.join('\n\n'),korean);
  const missing=plan.items[4];
  const record=api.parseCanonicalTranslationResult(output.replace(missing.openMarker,'').replace(missing.closeMarker,''),plan,'profile');
  record.fallbackAnchors[0].start++;
  const before=plain(record);
  const state={original:plan.source,canonical:record};
  assert.ok(api.canonicalRecordValid(record,plan.source));
  assert.equal(api.canonicalUsableFallbackAnchors(record).length,7);
  for(const style of ['side_sentence','below_sentence','by_line','by_paragraph']){
    assert.equal(api.canonicalPartialFullGroups(record,style).length,7);
    const shown=api.pickCachedMessageTranslation(state,'full:'+style+':lang:ko').text;
    for(const text of korean) assert.ok(shown.includes(text),text);
    assert.match(shown,/She set down the cup\.[ \n]\[그녀가 컵을 내려놓았다\.\]/);
  }
  assert.deepEqual(plain(record),before);
});

test('spaces around a protected literal do not split another healthy group when one marker is missing',()=>{
  const api=newApi();
  const source='Keep `gate_lock` sealed.\n\nShe heard a bell.\n\nMira lit a candle.';
  const {plan,output}=cannedCanonical(api,source,['유지해','봉인된 상태로.','그녀는 종소리를 들었다.','미라가 촛불을 켰다.']);
  const missing=plan.items[2],raw=output.replace(missing.openMarker,'').replace(missing.closeMarker,'');
  for(const gap of ['`gate_lock` ','  `gate_lock`  ']){
    const record=api.parseCanonicalTranslationResult(raw.replace(' `gate_lock` ',gap),plan,'profile');
    assert.equal(record.recoveredUnits,3);
    for(const style of ['side_sentence','below_sentence','by_line','by_paragraph']){
      assert.equal(api.canonicalPartialFullGroups(record,style).length,2);
      const shown=api.renderCanonicalTranslation(record,'full:'+style);
      assert.match(shown,/Keep `gate_lock` sealed\.[ \n]\[유지해 `gate_lock` 봉인된 상태로\.\]/);
      assert.match(shown,/그녀는 종소리를 들었다\./);
    }
  }
  const changed=api.parseCanonicalTranslationResult(raw.replace(' `gate_lock` ',' extra `gate_lock` '),plan,'profile');
  assert.ok(api.renderCanonicalTranslation(changed,'full:by_paragraph').includes('extra'));
  assert.equal(api.canonicalPartialFullGroups(changed,'by_paragraph').length,1);
});

test('input translation preserves real translated headings and invokes no discarded cleaner',async()=>{
  const api=newApi();
  api.sandbox.cleanTranslationArtifacts=()=>{throw Error('unnecessary cleaner');};
  for(const [source,response] of [['번역문:\n그는 웃었다.','Translation:\nHe laughed.'],['답변:\n그는 웃었다.','Answer:\nHe laughed.']]){
    let requests=0;
    api.context.ConnectionManagerRequestService={async sendRequest(){requests++;return {content:response};}};
    assert.equal(await api.translateInputToEnglish(source),response);
    assert.equal(requests,1);
  }
});

test('optional reasoning translation preserves a genuine refusal-like sentence',async()=>{
  const api=newApi({chatMode:'ko',translateReasoning:true});
  const source=english[0],{record}=cannedCanonical(api,source,[korean[0]]);
  const key=api.hash(source),mode=api.translationCacheKey('ko');
  const state={original:source,originalHash:key,activeMode:mode,showing:true,canonical:record};
  const msg={name:'Mira',mes:source,extra:{reasoning:'I cannot fulfill that request.',phraseDesk:{activeKey:key,activeMode:mode,variants:{[key]:state},showing:true}}};
  api.pdSetDisplay(msg.extra,korean[0]); api.context.chat=[msg]; api.context.chatId='reasoning-fixture';
  api.sandbox.document.getElementById=()=>null;
  api.sandbox.pdSyncReasoningForPayload=()=>false;
  let requests=0;
  const reply='그 요청을 수행할 수 없습니다.';
  api.context.ConnectionManagerRequestService={async sendRequest(){requests++;return {content:reply};}};
  assert.equal(await api.pdRequestReasoningTranslation({idx:0,msg,source:'Mira'},false,{silent:true}),true);
  assert.equal(requests,1);
  assert.equal(api.pdReasoningCachedText(api.pdReasoningCacheFor(msg,msg.extra.reasoning),'ko'),reply);
  assert.equal(msg.extra.display_text,korean[0]);
});

test('confirmed current stamped batches do zero canonical plan, quality, or projection work',()=>{
  const api=newApi({chatMode:'full'});
  const source=english.join('\n\n'),{record}=cannedCanonical(api,source,korean);
  const key=api.hash(source),mode=api.translationCacheKey('full');
  const display=api.displayTranslationText(api.renderCanonicalTranslation(record,mode),mode);
  const payloads=Array.from({length:100},(_,idx)=>{
    const state={original:source,originalHash:key,activeMode:mode,showing:true,canonical:structuredClone(record)};
    const msg={mes:source,extra:{phraseDesk:{activeKey:key,activeMode:mode,variants:{[key]:state},showing:true}}};
    api.pdSetDisplay(msg.extra,display);
    return {idx,msg,mes:{},textEl:{length:1,html:()=>display,find:()=>({length:0})}};
  });
  api.context.chat=payloads.map(p=>p.msg);
  api.sandbox.document.documentElement.contains=()=>true;
  for(const name of ['createCanonicalTranslationPlan','canonicalRecordValid','analyzeChatTranslationQuality','renderCanonicalTranslation','pickCachedMessageTranslation'])
    api.sandbox[name]=()=>{throw Error('unexpected '+name);};
  assert.equal(payloads.filter(p=>api.payloadAlreadyTranslatedOnScreen(p)).length,100);
  payloads[0].msg.extra.display_text='foreign';
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payloads[0]),false);
  payloads[1].msg.mes='The source changed.';
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payloads[1]),false);
  const stale=payloads[3].msg;
  const nextSource='Another valid cached swipe.';
  const nextKey=api.hash(nextSource);
  stale.mes=nextSource;
  stale.extra.phraseDesk.variants[nextKey]={ original:nextSource, originalHash:nextKey, showing:true, activeMode:mode };
  // The old display has an intact stamp, but belongs to a different source.
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payloads[3]),false);
  api.settings.chatMode='ko';
  assert.equal(api.payloadAlreadyTranslatedOnScreen(payloads[2]),false);
});

test('cached structurally valid records are not reanalyzed for semantic quality',()=>{
  const api=newApi();
  const {plan,record}=cannedCanonical(api,english.join('\n\n'),korean);
  api.sandbox.analyzeChatTranslationQuality=()=>{throw Error('cached quality should not run');};
  assert.equal(api.canonicalRecordForState({original:plan.source,canonical:record},api.translationCacheKey('full')),record);
});

test('incomplete split retranslation preserves a previous successful view and releases the queue',async()=>{
  const api=newApi();
  const {msg,payload,outputs}=splitFixture(api);
  let calls=0;
  api.context.ConnectionManagerRequestService={async sendRequest(){
    const i=calls++;
    if(i===4) throw new Error('Bad Request');
    return {content:outputs[i%3]};
  }};
  assert.equal((await api.translateMessagePayload(payload,false,{silent:true})).status,'processed');
  const before=plain(msg);
  assert.equal((await api.translateMessagePayload(payload,true,{silent:true})).status,'failed');
  assert.deepEqual(plain(msg),before);
  assert.equal((await api.translateMessagePayload(payload,false,{auto:true,silent:true})).reason,'shown');
  assert.equal(calls,6);
});

test('a malformed identifier in a single reply cannot replace a complete translation',async()=>{
    for (const is_user of [true,false]) {
        const api=newApi();
        const {msg,payload,plan}=splitFixture(api);
        msg.is_user=is_user;
        api.sandbox.splitCanonicalAIInput=()=>[{text:plan.promptSource,unitCount:3}];
        let calls=0;
        const complete=korean.slice(0,3).map((text,i)=>`[u${i+1}]${text}[/u${i+1}]`).join('\n');
        api.context.ConnectionManagerRequestService={async sendRequest(){
            return {content:++calls===1?complete:complete.replace('[/u2]','[/u99]')};
        }};
        assert.equal((await api.translateMessagePayload(payload,false,{silent:true})).status,'processed');
        assert.ok(msg.extra.display_text.includes(korean[1]));
        const before=plain(msg);
        assert.equal((await api.translateMessagePayload(payload,true,{silent:true})).status,'failed');
        assert.deepEqual(plain(msg),before);
        assert.equal(calls,2);
    }
});

test('a partial replacement must retain the previously verified pairs',async()=>{
    const api=newApi();
    const {msg,payload,plan}=splitFixture(api);
    api.sandbox.splitCanonicalAIInput=()=>[{text:plan.promptSource,unitCount:3}];
    const raw=korean.slice(0,3).map((text,i)=>`[u${i+1}]${text}[/u${i+1}]`).join('\n');
    const replies=[
        raw.replace('[/u2]','[/u98]').replace('[/u3]','[/u99]'),
        raw.replace('[/u1]','[/u97]'),
        raw.replace('[/u3]','[/u99]'),
    ];
    api.context.ConnectionManagerRequestService={async sendRequest(){return {content:replies.shift()};}};
    const units=()=>api.canonicalForLanguage(msg.extra.phraseDesk.variants[api.hash(msg.mes)],api.translationCacheKey('full')).units;
    await api.translateMessagePayload(payload,false,{silent:true});
    assert.deepEqual(plain(units().map(unit=>unit.id)),['0001']);
    const before=plain(msg);
    assert.equal((await api.translateMessagePayload(payload,true,{silent:true})).status,'failed');
    assert.deepEqual(plain(msg),before);
    await api.translateMessagePayload(payload,true,{silent:true});
    assert.deepEqual(plain(units().map(unit=>unit.id)),['0001','0002']);
    assert.equal(replies.length,0);
});

test('late responses never attach to a different swipe, chat or cancelled request',async()=>{
  for(const change of ['swipe','chat','cancel']){
    const api=newApi();
    const {msg,payload,outputs}=splitFixture(api,1);
    api.context.ConnectionManagerRequestService={async sendRequest(){
      if(change==='swipe')msg.swipe_id=2;
      if(change==='chat')api.context.chatId='another';
      if(change==='cancel')api.cancelMessageTranslationSilently();
      return {content:outputs[0]};
    }};
    const outcome=await api.translateMessagePayload(payload,false,{silent:true});
    assert.equal(outcome.reason,change==='cancel'?'cancelled':'stale-target');
    assert.equal(msg.extra.display_text,undefined);
    assert.ok(!msg.extra.phraseDesk?.variants?.[api.hash(msg.mes)]?.canonical);
  }
});
