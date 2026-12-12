import assert from 'node:assert/strict';
import test from 'node:test';
import { compactPhraseStore, detachStoredCanonicalSources, phraseStoreOriginal, phraseStoreTranslations, phraseDeskCacheMatchesSource } from './pd-safe-utils.js';
import { loadPhraseDesk, cannedCanonical } from './test-helpers.mjs';

const source = 'The visitor set a sealed letter beside the candle and listened carefully.';
const other = 'The visitor did not open the second letter until the following morning.';
const snapshot = value => JSON.parse(JSON.stringify(value));

test('compact cache keeps compatible fields and independently restorable swipe snapshots', () => {
  const api = loadPhraseDesk();
  const first = cannedCanonical(api, source, ['방문객은 봉인된 편지를 촛불 옆에 조용히 내려놓은 뒤 바깥의 발자국 소리에 귀를 기울였다.']).record;
  const second = { ...first, targetLanguage:'en', source:other, fallbackKorean:first.plainKorean };
  const fallback = { ...first, fallbackKorean:first.plainKorean };
  const state = { original:source, canonical: fallback, canonicals:{ en:second },
    translations:{ legacy:'A long translation preserved even in legacy display modes.' }, showing:true };
  const root = { original:source, activeKey:'a', variants:{ a:state, b:{ original:other } },
    translations:{ ...state.translations }, showing:true };
  const extra = { original_mes:source, phraseDeskOriginal:source, display_text:first.plainKorean, phraseDesk:root };
  const previous = snapshot(extra);
  const before = api.pickCachedMessageTranslation(state,'full');
  compactPhraseStore(root);
  const serialized = JSON.stringify(extra);
  assert.ok(serialized.length < JSON.stringify(previous).length);
  assert.equal(Object.hasOwn(root,'original'),false);
  assert.equal(Object.hasOwn(state.canonical,'source'),false);
  assert.equal(Object.hasOwn(state.canonical,'fallbackKorean'),false);
  assert.equal(phraseStoreOriginal(root),source);
  assert.deepEqual(phraseStoreTranslations(root),previous.phraseDesk.translations);
  root.activeKey = 'b';
  assert.equal(phraseStoreOriginal(root),source,'the mirror remains attached to the original variant');
  root.activeKey = 'a';
  const swipeExtra = structuredClone(JSON.parse(serialized));
  const read = swipeExtra.phraseDesk.variants.a;
  const reopening = api.canonicalForLanguage(read,'full');
  assert.equal(reopening.source,source);
  assert.equal(reopening.fallbackKorean,previous.phraseDesk.variants.a.canonical.fallbackKorean);
  assert.equal(api.canonicalForLanguage(read,'full'),reopening);
  assert.equal(api.canonicalForLanguage(read,'full:lang:en').source,other);
  assert.deepEqual(snapshot(api.pickCachedMessageTranslation(read,'full')),snapshot(before));
  assert.equal(JSON.stringify(swipeExtra),serialized);
  assert.equal(swipeExtra.original_mes,source);
  assert.equal(swipeExtra.phraseDeskOriginal,source);
  assert.equal(swipeExtra.display_text,first.plainKorean);
  assert.equal(phraseDeskCacheMatchesSource(swipeExtra,source),true);
  assert.equal(phraseDeskCacheMatchesSource(previous,source),true);
});

test('unequal fields remain distinct and moving to an edited source preserves the old record', () => {
  const api = loadPhraseDesk();
  const record = { source, plainKorean:'서로 다른 원문과 서로 다른 번역은 그대로 유지되어야 합니다.', fallbackKorean:'다른 번역입니다.' };
  const store = { activeKey:'a', original:other, translations:{full:'root'}, variants:{
    a:{ original:source, translations:{full:'variant'}, canonical:record },
  } };
  compactPhraseStore(store);
  assert.equal(store.original,other);
  assert.equal(store.translations.full,'root');
  assert.equal(record.fallbackKorean,'다른 번역입니다.');
  const state=store.variants.a;
  const original=api.canonicalForLanguage(state,'full');
  assert.equal(original.source,source);
  detachStoredCanonicalSources(state);
  state.original=other;
  assert.equal(JSON.parse(JSON.stringify(original)).source,source);
  assert.equal(Object.hasOwn(original,'pdSharedSource'),false);
  assert.equal(api.canonicalForLanguage(state,'full').source,source);
});
