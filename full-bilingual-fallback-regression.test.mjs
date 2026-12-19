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

test('all full modes keep the complete fallback and exact original without inventing sentence pairs', () => {
  const api=loadPhraseDesk();
  const source='“Keep the door shut.” Keep `[[PDU-LEGACY-0001]]` intact.';
  const plan=api.createCanonicalTranslationPlan(source);
  const unaligned=api.parseCanonicalTranslationResult('“문을 닫아 둬.” 그대로 둬.',plan,'profile');
  assert.equal(unaligned.complete,false);
  assert.equal(unaligned.partial,false);
  for (const record of [partialRecord(api),unaligned]) {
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

test('existing fallback display can be rematerialized without a paid request or overwriting other extensions', () => {
  const api=loadPhraseDesk({seed:{targetLanguage:'ko',chatMode:'full'}});
  const record=partialRecord(api);
  const key=api.hash(record.source);
  const mode='full:side_sentence:v8:lang:ko';
  const old=api.displayTranslationText(api.renderCanonicalTranslation(record,'ko'),mode);
  const expected=api.displayTranslationText(api.renderCanonicalTranslation(record,mode),mode);
  function message(stamped=true,foreign=false) {
    const state={original:record.source,originalHash:key,canonical:snapshot(record),showing:true,activeMode:mode};
    const root={activeKey:key,activeMode:mode,showing:true,variants:{[key]:state}};
    const extra={phraseDesk:root,display_text:foreign?'another extension':old};
    if(stamped)extra.phraseDeskDisplayHash=api.pdDisplayStamp(old);
    return {mes:record.source,extra};
  }
  const messages=[message(true),message(false),message(true,true)];
  api.context.chat.push(...messages);
  const foreign=snapshot(messages[2]);
  assert.equal(api.pdOwnsDisplay(messages[1].extra),true);
  assert.equal(api.synchronizeStoredCanonicalViews(mode),true);
  for(const msg of messages.slice(0,2)){
    assert.equal(msg.mes,record.source);
    assert.equal(msg.extra.display_text,expected);
    assert.equal(api.pdOwnsDisplay(msg.extra),true);
    assert.deepEqual(snapshot(msg.extra.phraseDesk.variants[key].canonical),snapshot(record));
  }
  assert.deepEqual(snapshot(messages[2]),foreign);
  api.synchronizeStoredCanonicalViews('ko:lang:ko');
  for(const msg of messages.slice(0,2))assert.equal(msg.extra.display_text,old);
  api.synchronizeStoredCanonicalViews(mode);
  for(const msg of messages.slice(0,2))assert.equal(msg.extra.display_text,expected);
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
