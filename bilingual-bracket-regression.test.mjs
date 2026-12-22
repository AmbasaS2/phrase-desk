import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPhraseDesk, cannedCanonical } from './test-helpers.mjs';
import { splitBilingualSelection } from './pd-safe-utils.js';

const modes = ['dialogue','full:side_sentence:v8','full:below_sentence:v8','full:by_line:v8','full:by_paragraph:v8'];
test('all paired canonical layouts project three delimiters from the same saved record', () => {
  const api = loadPhraseDesk();
  const source = '"I missed you."';
  const {record} = cannedCanonical(api, source, ['보고 싶었어.']);
  assert.equal(record.complete,true);
  const before = JSON.stringify(record);
  const key = api.translationCacheKey('full');
  const translationOnly = api.renderCanonicalTranslation(record,'ko:lang:ko');
  const separateOnly = api.renderCanonicalTranslation(record,'full:separate:v8:lang:ko');
  const prompt = api.buildPrompt('fixture','full',{canonicalSupported:false});
  for (const [style,open,close] of [['square','[',']'],['curly','{','}'],['round','(',')']]) {
    api.settings.bilingualBracket = style;
    for (const mode of modes) {
      const shown = api.renderCanonicalTranslation(record, mode+':lang:ko');
      assert.ok([open+'보고 싶었어.'+close,open+'"보고 싶었어."'+close,open+'“보고 싶었어.”'+close].some(x=>shown.includes(x)), style+'/'+mode+': '+shown);
      assert.ok(shown.includes('I missed you.'));
      assert.doesNotMatch(shown,/PDU-|PD_FMT/);
    }
    assert.equal(api.translationCacheKey('full'),key);
    assert.equal(api.buildPrompt('fixture','full',{canonicalSupported:false}),prompt);
    assert.equal(api.renderCanonicalTranslation(record,'ko:lang:ko'),translationOnly);
    const separate = api.renderCanonicalTranslation(record,'full:separate:v8:lang:ko');
    assert.ok(separate.includes(source));
    assert.equal(separate,separateOnly);
    assert.equal(JSON.stringify(record),before);
  }
});

test('only the generated outer bracket changes; nested punctuation and source text remain intact', () => {
  const api = loadPhraseDesk();
  const source = '"I know (really) [now] {yes}."';
  const {record} = cannedCanonical(api, source, ['알아 (정말) [지금] {그래}.']);
  assert.equal(record.complete,true);
  for(const [style,open,close] of [['square','[',']'],['curly','{','}'],['round','(',')']]) {
    const view=api.renderCanonicalTranslation(record,'dialogue:lang:ko',style);
    assert.ok(view.includes('I know (really) [now] {yes}.'),view);
    assert.ok(view.includes(open+'알아 (정말) [지금] {그래}.'+close),view);
    const pairs=api.pdBilingualBracketMatches(view,style);
    assert.ok(pairs.some(pair=>pair.body==='알아 (정말) [지금] {그래}.'),view);
  }
  assert.equal(api.pdBilingualBracketMatches('{{user}}','curly').length,0);
  assert.equal(api.pdBilingualBracketMatches('[label](https://example.com)','square').length,0);
});

test('selection and notes read matching brackets, not mismatched punctuation', () => {
  const api=loadPhraseDesk();
  for(const pair of ['[보고 싶었어.]','{보고 싶었어.}','(보고 싶었어.)','（보고 싶었어.）']) {
    assert.deepEqual(splitBilingualSelection('I missed you. '+pair),{text:'I missed you.',meaning:'보고 싶었어.'});
    if(!pair.startsWith('（')) assert.equal(api.bracketMeaningText(pair),'보고 싶었어.');
  }
  assert.equal(splitBilingualSelection('I missed you. [보고 싶었어.)').meaning,'');
});

test('owned display bracket stamp can change without touching other extension text', () => {
  const api=loadPhraseDesk();
  const extra={display_text:'foreign', unrelated:true};
  api.pdSetDisplay(extra,'ours {뜻}','curly');
  assert.equal(extra.phraseDeskBracketStyle,'curly');
  assert.ok(api.pdOwnsDisplay(extra));
  api.pdSetDisplay(extra,'ours (뜻)','round');
  assert.equal(extra.phraseDeskBracketStyle,'round');
  api.pdSetDisplay(extra,'ours [뜻]','square');
  assert.equal(extra.phraseDeskBracketStyle,undefined);
  api.pdClearDisplay(extra);
  assert.equal(extra.display_text,'foreign');
  assert.equal(extra.unrelated,true);
});
