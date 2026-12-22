import assert from 'node:assert/strict';
import test from 'node:test';
import { cannedCanonical, loadPhraseDesk } from './test-helpers.mjs';

const api = loadPhraseDesk({seed:{targetLanguage:'ko',chatMode:'ko'}});
const source = [
  '<infoblock>',
  '[Date: 2030.01.01 | Day: Tue | Time: 09:35]',
  '[Location: East gate, morning market near the public gardens]',
  '[Weather: Bright morning with a light wind carrying the scent of fresh bread and garden herbs]',
  '[Mood: Niko: (￣ヘ￣) reluctant return to sorting boxes',
  'Lena: (◕‿◕)♪ pleased with the new sign',
  'Ronan: (・_・) quiet anticipation',
  'Jasper: (￣ω￣) checking the list with pride]',
  '</infoblock>',
].join('\n');
const english = [
  'East gate, morning market near the public gardens',
  'Bright morning with a light wind carrying the scent of fresh bread and garden herbs',
  'Niko', 'reluctant return to sorting boxes',
  'Lena', 'pleased with the new sign',
  'Ronan', 'quiet anticipation',
  'Jasper', 'checking the list with pride',
];
const korean = ['시립 정원 근처 아침 시장 동문','갓 구운 빵과 허브 향이 섞인 맑은 아침','니코','상자를 마지못해 다시 정리함','레나','새 간판이 마음에 듦','로넌','조용한 기대감','재스퍼','뿌듯하게 목록을 확인하는 중'];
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
  const inner = '<Inner_Info><small>\n💭 Little Sparrow: *near the fountain* "they found the blue paint and now they\'re painting the sign. finally. this is the brightest corner of the whole market."\n</small></Inner_Info>\n\n';
  const original = inner + source;
  const plan = api.createCanonicalTranslationPlan(original);
  let response = plan.promptSource;
  const pairs = [
    ['Little Sparrow','작은 참새'],
    ['near the fountain','분수 근처에서'],
    ["they found the blue paint and now they're painting the sign.",'파란 물감을 찾더니 간판을 칠하고 있네.'],
    ['finally.','드디어.'],
    ['this is the brightest corner of the whole market.','시장 전체에서 여기가 가장 밝은 곳이야.'],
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
  assert.match(api.renderCanonicalTranslation(record,'ko'),/Niko: \(￣ヘ￣\) 상자를/);
});

test('new records allow user prompt name spelling and unchanged proper names', () => {
  const names = korean.slice();
  names[2] = '에이잭스';
  names[4] = 'Lena';
  const {record} = cannedCanonical(api,source,names);
  assert.equal(record.complete,true);
  assert.ok(api.canonicalRecordValid(record,source,'profile'));
  const visible = api.renderCanonicalTranslation(record,'ko');
  assert.match(visible,/에이잭스: \(￣ヘ￣\)/);
  assert.match(visible,/Lena: \(◕‿◕\)♪/);
});
