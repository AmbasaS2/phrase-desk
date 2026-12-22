import assert from 'node:assert/strict';
import test from 'node:test';
import { cannedCanonical, loadPhraseDesk } from './test-helpers.mjs';

const modes = ['full','full:side_sentence:v8','full:below_sentence:v8','full:by_line:v8','full:by_paragraph:v8','full:separate:v8'];
const snapshot = value => JSON.parse(JSON.stringify(value));

function partialRecord(api) {
  const {plan,output} = cannedCanonical(api,'Keep `gate_lock` sealed. Tell Mira.',['유지해','봉인된 상태로.','미라에게 알려.']);
  const raw=output.replace(`유지해${plan.items[0].closeMarker} \`gate_lock\``,`\`gate_lock\`를${plan.items[0].closeMarker}`);
  const record=api.parseCanonicalTranslationResult(raw,plan,'profile');
  assert.equal(record.partial,true);
  assert.equal(record.missingUnits,1);
  return record;
}

test('unaligned and anchorless records always show the entire translation and original separately', () => {
  const api=loadPhraseDesk();
  const source='“Keep the door shut.” Keep `[[PDU-LEGACY-0001]]` intact.';
  const plan=api.createCanonicalTranslationPlan(source);
  const unaligned=api.parseCanonicalTranslationResult('“문을 닫아 둬.” 그대로 둬.',plan,'profile');
  assert.equal(unaligned.complete,false);
  assert.equal(unaligned.partial,false);
  const anchorless={...partialRecord(api),fallbackAnchors:[]};
  for (const record of [anchorless,unaligned]) {
    const previous=snapshot(record);
    const translated=api.renderCanonicalTranslation(record,'ko');
    for (const mode of modes) {
      const key=mode+':lang:ko';
      assert.equal(api.renderCanonicalTranslation(record,key),[translated,'---',record.source].join('\n\n'));
      const state={original:record.source,canonical:snapshot(record)};
      assert.equal(api.pickCachedMessageTranslation(state,key).text,[translated,'---',record.source].join('\n\n'));
      assert.equal(api.bilingualTranslationCandidates(record,'square',key).size,0);
    }
    assert.deepEqual(snapshot(record),previous,'display selection must not rewrite canonical data');
  }
});

test('eight of nine anchored units keep the selected paired style and only the unproven group separates', () => {
  const api=loadPhraseDesk();
  const english=['Mira opened the door.','She set down the cup.','A bird flew past.','The lantern flickered.','She heard a bell.','The gate slammed shut.','Night fell.','Mira lit a candle.','The room grew warm.'];
  const korean=['미라가 문을 열었다.','그녀가 컵을 내려놓았다.','새가 지나갔다.','등불이 깜박였다.','그녀는 종소리를 들었다.','문이 쾅 닫혔다.','밤이 되었다.','미라가 촛불을 켰다.','방이 따뜻해졌다.'];
  const source=english.join('\n\n');
  const {plan,output}=cannedCanonical(api,source,korean);
  assert.equal(plan.items.length,9);
  const missing=plan.items[4];
  const record=api.parseCanonicalTranslationResult(output.replace(missing.openMarker,'').replace(missing.closeMarker,''),plan,'profile');
  assert.equal(record.partial,true);
  assert.equal(record.recoveredUnits,8);
  assert.equal(record.fallbackAnchors.length,8);
  const before=snapshot(record);
  for(const mode of modes){
    const explicitSeparate=mode.includes(':separate');
    const side=mode==='full'||mode.includes(':side_sentence');
    const key=mode+':lang:ko';
    const visible=api.renderCanonicalTranslation(record,key);
    const expected=explicitSeparate ? [korean.join('\n\n'),'---',source].join('\n\n')
      : english.map((text,i)=>i===4?[korean[i],'---',text].join('\n\n'):text+(side?' ':'\n')+'['+korean[i]+']').join('\n\n');
    // Exact content, ordering, no duplicate paid text, no guessed pairs.
    assert.equal(visible,expected,mode);
    const state={original:source,canonical:snapshot(record)};
    assert.equal(api.pickCachedMessageTranslation(state,key).text,expected);
    const candidates=api.bilingualTranslationCandidates(record,'square',key);
    assert.equal(candidates.size,explicitSeparate?0:8);
    assert.equal(candidates.has(korean[4]),false);
  }
  assert.deepEqual(snapshot(record),before);
});

test('partial paragraph may use smaller intact sentences, but an unproven anchor cannot be paired', () => {
  const api=loadPhraseDesk();
  const record=partialRecord(api);
  for (const spec of ['side_sentence','below_sentence','by_line','by_paragraph']){
    const side=spec==='side_sentence';
    const expected=['`gate_lock`를 봉인된 상태로.','---','Keep `gate_lock` sealed.','Tell Mira.'+(side?' ':'\n')+'[미라에게 알려.]'].join('\n\n');
    assert.equal(api.renderCanonicalTranslation(record,'full:'+spec),expected);
    assert.deepEqual(Array.from(api.bilingualTranslationCandidates(record,'square','full:'+spec)),['미라에게 알려.']);
    assert.notEqual(api.renderCanonicalTranslation(record,'full:'+spec,'round'),expected);
    assert.match(api.renderCanonicalTranslation(record,'full:'+spec,'round'),/\(미라에게 알려\.\)/);
  }
  const noAnchor={...record,fallbackAnchors:record.fallbackAnchors.filter(anchor=>anchor.id!==record.units.at(-1).id)};
  assert.equal(api.canonicalPartialFullGroups(noAnchor,'side_sentence').length,0);
  assert.equal(api.renderCanonicalTranslation(noAnchor,'full:side_sentence'),[record.fallbackKorean,'---',record.source].join('\n\n'));
});

test('healthy paragraphs remain whole and only the damaged paragraph steps down to intact sentence pairs', () => {
  const api=loadPhraseDesk();
  const source='Mira entered. She sat down.\n\nThe lantern went out. She heard a bell.\n\nThe sun rose. Day began.';
  const translations=['미라가 들어왔다.','그녀가 앉았다.','등불이 꺼졌다.','그녀는 종소리를 들었다.','해가 떴다.','하루가 시작됐다.'];
  const {plan,output}=cannedCanonical(api,source,translations);
  const item=plan.items[2];
  const record=api.parseCanonicalTranslationResult(output.replace(item.openMarker,'').replace(item.closeMarker,''),plan,'profile');
  assert.equal(record.partial,true);
  assert.equal(api.renderCanonicalTranslation(record,'full:by_paragraph'),[
    'Mira entered. She sat down.\n[미라가 들어왔다. 그녀가 앉았다.]',
    '등불이 꺼졌다.','---','The lantern went out.',
    'She heard a bell.\n[그녀는 종소리를 들었다.]',
    'The sun rose. Day began.\n[해가 떴다. 하루가 시작됐다.]'
  ].join('\n\n'));
});

test('unproven protected HTML blocks stay intact while neighboring groups remain paired', () => {
  const api=loadPhraseDesk();
  const source='First came the rain.\n\n<infoblock>\n[Energy: very tired]\n[Location: Great Hall]\n</infoblock>\n\nThe visitor left.';
  const {plan,output}=cannedCanonical(api,source,['비가 먼저 내렸다.','아주 피곤함','대연회장','방문객이 떠났다.']);
  const item=plan.items[1];
  const record=api.parseCanonicalTranslationResult(output.replace(item.openMarker,'').replace(item.closeMarker,''),plan,'profile');
  assert.equal(record.partial,true);
  const shown=api.renderCanonicalTranslation(record,'full:by_line');
  assert.equal(shown,[
    'First came the rain.\n[비가 먼저 내렸다.]',
    '[Energy: 아주 피곤함]\n[Location: 대연회장]',
    '---',
    '<infoblock>\n[Energy: very tired]\n[Location: Great Hall]\n</infoblock>',
    'The visitor left.\n[방문객이 떠났다.]'
  ].join('\n\n'));
  assert.equal(api.bilingualTranslationCandidates(record,'square','full:by_line').has('대연회장'),false);
});

test('a healthy quoted group remains paired when the model normalizes double quotes', () => {
  const api=loadPhraseDesk();
  const source='She stayed silent. “Tell me.” Then she waited.';
  const {plan,output}=cannedCanonical(api,source,['그녀는 말이 없었다.','말해 줘.','그러고는 기다렸다.']);
  const first=plan.items[0];
  const record=api.parseCanonicalTranslationResult(output.replace(first.openMarker,'').replace(first.closeMarker,'').replace(/[“”]/g,'"'),plan,'profile');
  assert.equal(record.partial,true);
  assert.equal(api.renderCanonicalTranslation(record,'full:side_sentence'),
    '그녀는 말이 없었다.\n\n---\n\nShe stayed silent.\n\n"Tell me. [말해 줘.]" Then she waited. [그러고는 기다렸다.]');
});

test('existing fallback display can be rematerialized without a paid request or overwriting other extensions', () => {
  const api=loadPhraseDesk({seed:{targetLanguage:'ko',chatMode:'full'}});
  const record=partialRecord(api);
  const key=api.hash(record.source);
  const mode='full:side_sentence:v8:lang:ko';
  const old=api.displayTranslationText(api.renderCanonicalTranslation(record,'ko'),mode);
  const expected=api.displayTranslationText(api.renderCanonicalTranslation(record,mode),mode);
  function message(stamped=true,foreign=false,previous=old) {
    const state={original:record.source,originalHash:key,canonical:snapshot(record),showing:true,activeMode:mode};
    const root={activeKey:key,activeMode:mode,showing:true,variants:{[key]:state}};
    const extra={phraseDesk:root,display_text:foreign?'another extension':previous};
    if(stamped)extra.phraseDeskDisplayHash=api.pdDisplayStamp(old);
    return {mes:record.source,extra};
  }
  const messages=[message(true),message(false),message(false,false,api.renderCanonicalFallbackSeparate(record,old)),message(true,true)];
  api.context.chat.push(...messages);
  const foreign=snapshot(messages[3]);
  assert.equal(api.pdOwnsDisplay(messages[1].extra),true);
  assert.equal(api.synchronizeStoredCanonicalViews(mode),true);
  for(const msg of messages.slice(0,3)){
    assert.equal(msg.mes,record.source);
    assert.equal(msg.extra.display_text,expected);
    assert.equal(api.pdOwnsDisplay(msg.extra),true);
    assert.deepEqual(snapshot(msg.extra.phraseDesk.variants[key].canonical),snapshot(record));
  }
  assert.deepEqual(snapshot(messages[3]),foreign);
  api.synchronizeStoredCanonicalViews('ko:lang:ko');
  for(const msg of messages.slice(0,3))assert.equal(msg.extra.display_text,old);
  api.synchronizeStoredCanonicalViews(mode);
  for(const msg of messages.slice(0,3))assert.equal(msg.extra.display_text,expected);
});

test('fallback separation works for Google and non-Korean targets, never invents an empty result', () => {
  const api=loadPhraseDesk({locale:'ja-JP',seed:{targetLanguage:'ja',translationEngine:'google'}});
  const source='Keep the door closed.';
  const plan=api.createCanonicalTranslationPlan(source);
  const record=api.parseCanonicalTranslationResult('扉を閉めて。',plan,'google');
  const key='google:full:by_paragraph:v8:v1:lang:ja';
  assert.equal(api.renderCanonicalTranslation(record,key),'扉を閉めて。\n\n---\n\n'+source);
  assert.equal(api.pickCachedMessageTranslation({original:source,canonical:record},key).text,'扉を閉めて。\n\n---\n\n'+source);
  assert.equal(api.renderCanonicalFallbackSeparate(record,''),'');
  assert.equal(api.renderCanonicalFallbackSeparate(record,source),source);
});
