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
  'Ajax', 'grudging surrender to cheap beer',
  'Cole', 'finally in his element',
  'Claude', 'quiet decompression',
  'Vincent', 'drinking in resigned dignity',
];
const korean = ['럭비 캠프로 향하는 시골 외곽의 B-로드','짓눌린 풀 냄새가 섞인 맑은 밤하늘','아작스','싸구려 맥주에 마지못해 굴복함','콜','드디어 제 세상이 옴','클로드','조용한 긴장 해소','빈센트','체념 섞인 품위로 마시는 중'];
const expected = english.reduce((text, value, i) => text.replace(value, korean[i]), source);

test('explicit field labels, brackets, date/time and faces are literal but character names are translated', () => {
  const {plan,output,record} = cannedCanonical(api,source,korean);
  assert.deepEqual(Array.from(plan.items, item => item.sourceText), english);
  assert.equal(record.complete,true);
  assert.ok(api.canonicalRecordValid(record,source,'profile'));
  assert.equal(api.renderCanonicalTranslation(record,'ko'),expected);
  const damaged = output.replace('Date:','날짜:').replace('Day:','요일:').replace('Tue','화')
    .replace('Time:','시간:').replace('Location:','장소:').replace('Weather:','날씨:')
    .replace(plan.items[0].closeMarker + ']',plan.items[0].closeMarker)
    .replace('Mood:','분위기:');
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

test('the actual inner-thoughts plus info-panel layout survives all chat display modes', () => {
  const inner = '<Inner_Info><small>\n💭 Unnamed Cricket: *near the cooler* "they opened a cold box and now they\'re sitting still. finally. this is the most peaceful moment of the entire night."\n</small></Inner_Info>\n\n';
  const original = inner + source;
  const plan = api.createCanonicalTranslationPlan(original);
  let response = plan.promptSource;
  const pairs = [
    ['Unnamed Cricket','이름 없는 귀뚜라미'],
    ['near the cooler','쿨러 근처에서'],
    ["they opened a cold box and now they're sitting still.",'저들이 차가운 상자를 열더니 이제 가만히 앉아 있네.'],
    ['finally.','드디어.'],
    ['this is the most peaceful moment of the entire night.','이번 밤 통틀어 가장 평화로운 순간이야.'],
    ...english.map((text,i) => [text,korean[i]]),
  ];
  for (const item of plan.items) {
    let text = item.promptText;
    for (const [from,to] of pairs) text = text.replace(from,to);
    response = response.replace(item.openMarker + item.promptText + item.closeMarker,item.openMarker + text + item.closeMarker);
  }
  const record = api.parseCanonicalTranslationResult(response,plan,'profile');
  assert.equal(record.complete,true);
  assert.ok(api.canonicalRecordValid(record,original,'profile'));
  for (const mode of ['ko','dialogue','full:side_sentence','full:below_sentence','full:by_line','full:by_paragraph']) {
    const visible = api.renderCanonicalTranslation(record,mode);
    assert.ok(visible.includes(expected),mode);
    assert.equal(visible.split('<infoblock>').length,2,mode);
    assert.doesNotMatch(visible,/\[\[\/?PDU-|PD_FMT_/);
  }
  const separate = api.renderCanonicalTranslation(record,'full:separate');
  assert.ok(separate.endsWith(original));
  assert.equal(separate.split('<infoblock>').length,2);
});

test('1.6.33 saved records with protected character names remain valid', () => {
  const oldPlan = api.createCanonicalTranslationPlan(source,true);
  let output = oldPlan.promptSource;
  for (const item of oldPlan.items) {
    const translated = korean[english.indexOf(item.sourceText)];
    assert.ok(translated);
    output = output.replace(item.openMarker + item.promptText + item.closeMarker,
      item.openMarker + translated + item.closeMarker);
  }
  const record = api.parseCanonicalTranslationResult(output,oldPlan,'profile');
  assert.equal(record.complete,true);
  assert.equal(record.infoFieldProtection,true);
  assert.ok(api.canonicalRecordValid(record,source,'profile'));
  assert.match(api.renderCanonicalTranslation(record,'ko'),/Ajax: \(￣ヘ￣\) 싸구려/);
});

test('new records allow user prompt name spelling and unchanged proper names', () => {
  const names = korean.slice();
  names[2] = '에이잭스';
  names[4] = 'Cole';
  const {record} = cannedCanonical(api,source,names);
  assert.equal(record.complete,true);
  assert.ok(api.canonicalRecordValid(record,source,'profile'));
  const visible = api.renderCanonicalTranslation(record,'ko');
  assert.match(visible,/에이잭스: \(￣ヘ￣\)/);
  assert.match(visible,/Cole: \(◕‿◕\)♪/);
});
