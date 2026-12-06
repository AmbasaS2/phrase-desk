import assert from 'node:assert/strict';
import test from 'node:test';
import { cannedCanonical, loadPhraseDesk } from './test-helpers.mjs';

const api = loadPhraseDesk({seed:{targetLanguage:'ko',chatMode:'ko'}});
const source = [
  '<infoblock>',
  '[Date: 2025.07.15 | Day: Tue | Time: 01:02]',
  '[Location: Rural B-road, countryside outskirts en route to rugby camp]',
  '[Weather: Clear night sky with a cool breeze carrying the scent of crushed grass and distant rain]',
  '[Mood: Ajax: (￣ヘ￣) grudging surrender to cheap beer',
  'Cole: (◕‿◕)♪ finally in his element',
  'Claude: (・_・) quiet decompression',
  'Vincent: (￣ω￣) drinking in resigned dignity]',
  '</infoblock>',
].join('\n');
const english = [
  'Rural B-road, countryside outskirts en route to rugby camp',
  'Clear night sky with a cool breeze carrying the scent of crushed grass and distant rain',
  'grudging surrender to cheap beer',
  'finally in his element',
  'quiet decompression',
  'drinking in resigned dignity',
];
const korean = ['럭비 캠프로 향하는 시골 외곽의 B-로드','짓눌린 풀 냄새가 섞인 맑은 밤하늘','싸구려 맥주에 마지못해 굴복함','드디어 제 세상이 옴','조용한 긴장 해소','체념 섞인 품위로 마시는 중'];
const expected = english.reduce((text, value, i) => text.replace(value, korean[i]), source);

test('explicit info field labels, brackets, date/time, named mood entries and faces are source literals', () => {
  const {plan,output,record} = cannedCanonical(api,source,korean);
  assert.deepEqual(Array.from(plan.items, item => item.sourceText), english);
  assert.equal(record.complete,true);
  assert.ok(api.canonicalRecordValid(record,source,'profile'));
  assert.equal(api.renderCanonicalTranslation(record,'ko'),expected);
  const damaged = output.replace('Date:','날짜:').replace('Day:','요일:').replace('Tue','화')
    .replace('Time:','시간:').replace('Location:','장소:').replace('Weather:','날씨:')
    .replace(plan.items[0].closeMarker + ']',plan.items[0].closeMarker)
    .replace('Mood:','분위기:').replace('Ajax:','아작스:').replace('Cole:','콜:')
    .replace('Claude:','클로드:').replace('Vincent:','빈센트:');
  for (const engine of ['profile','google']) {
    const fixed = api.parseCanonicalTranslationResult(damaged,plan,engine);
    assert.equal(fixed.complete,true);
    assert.ok(api.canonicalRecordValid(fixed,source,engine));
    assert.equal(api.renderCanonicalTranslation(fixed,'ko'),expected);
  }
});

test('other custom panels work, while ordinary prose and raw code are not treated as fields', () => {
  const other = '<my_panel>\n[Energy: very tired]\n[Next step: return home]\n</my_panel>';
  const {plan,record} = cannedCanonical(api,other,['매우 피곤함','집으로 돌아가기']);
  assert.deepEqual(Array.from(plan.items, item => item.sourceText),['very tired','return home']);
  assert.equal(record.complete,true);
  assert.equal(api.renderCanonicalTranslation(record,'ko'),'<my_panel>\n[Energy: 매우 피곤함]\n[Next step: 집으로 돌아가기]\n</my_panel>');
  for (const plain of ['[Location: Near the sea]','<div>[Location: Near the sea]</div>','<code><infoblock>[Location: Near the sea]</infoblock></code>']) {
    assert.equal(api.createCanonicalTranslationPlan(plain).infoFieldRanges.length,0);
  }
});

test('a translated field label cannot authorize dropping unrelated spillover prose', () => {
  const {plan,output} = cannedCanonical(api,source,korean);
  const damaged = output.replace('Location:','장소:').replace('</infoblock>','</infoblock>\n새로운 문장이 나타났다.');
  const fixed = api.parseCanonicalTranslationResult(damaged,plan,'profile');
  assert.equal(fixed.complete,false);
  assert.match(api.renderCanonicalTranslation(fixed,'ko'),/새로운 문장이 나타났다/);
});

test('previously saved aligned records remain valid without a cache migration', () => {
  const original = '<infoblock>\n[Location: Near the sea]\n</infoblock>';
  const plan = api.createCanonicalTranslationPlan(original,false);
  assert.equal(plan.items.length,1);
  const item = plan.items[0];
  const response = plan.promptSource.replace(item.openMarker + item.promptText + item.closeMarker,item.openMarker + '[장소: 바닷가]' + item.closeMarker);
  const record = api.parseCanonicalTranslationResult(response,plan,'profile');
  assert.equal(record.complete,true);
  delete record.infoFieldProtection;
  assert.ok(api.canonicalRecordValid(record,original,'profile'));
});
