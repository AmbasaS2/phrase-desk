import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pdTranslationKey, pdT, pdUi, initPdI18n, getUiLocale } from './pd-i18n.js';

const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const locales = ['en','ko','ja','fr','es','zh-cn','zh-tw'];
const catalogs = Object.fromEntries(locales.map(lang => [lang, JSON.parse(readFileSync(new URL('./i18n/'+lang+'.json', import.meta.url),'utf8'))]));
const placeholders = value => [...value.matchAll(/\$\{\d+\}/g)].map(match => match[0]).sort();
const structure = value => [...value.matchAll(/<[^>]+>/g)].map(match => match[0].replace(/placeholder="[^"]*"/g,'placeholder=""'));
const begin = source.indexOf('  const html = pdUi' + String.fromCharCode(96), source.indexOf('function setupSettingsPanel()'));
const end = source.indexOf("\n  ($('#extensions_settings').length ? $('#extensions_settings') : $('#extensions_settings2')).append(html);", begin);
assert.ok(begin >= 0 && end > begin);
function renderSettings(ui, t) {
  return new Function('pdUi','pdT','esc','DISPLAY_NAME','opts','languageSelectOptions','settings','char','currentPrompt','SHOW_DEBUG','debugText',
    source.slice(begin,end)+'\nreturn html;')(ui,t,String,'🔤 Phrase Desk','PROFILE_OPTIONS',()=> 'LANGUAGE_OPTIONS',{notebook:[1,2]},'CHARACTER_FIXTURE',()=> 'PROMPT_FIXTURE',false,()=> '');
}
const template = renderSettings(parts => parts.reduce((out, part, i) => out + part + (i < parts.length - 1 ? '$'+'{'+i+'}' : ''), ''), value=>value);
const settingsKey = pdTranslationKey(template);
const fixtureStrings = [
  '학습 데이터 저장소를 사용할 수 없습니다. 기존 데이터는 보존되어 있습니다.',
  '취소',
  '긴 메시지의 일부 구간을 번역하지 못했습니다. 받은 번역 결과라도 유지할게요. 죄송합니다...',
  '연결 프로필을... 못 찾겠어요...',
  '직접 지정한 언어의 이름을 먼저 입력해주세요.',
  '번역할 입력문이 없는데요.',
  '입력문 재번역 완료!',
  '선택한 표현이 어디 갔는지 모르겠습니다.',
  '(답변을 입력하셔야 하는데...?)',
  '표현 저장',
  '표현',
  'AI가 추정하는 학습 수준입니다.',
  '현재 캐릭터',
  'Phrase Desk 마지막 메시지 번역 상태',
  'Phrase Desk 전체 채팅 번역 상태',
];

test('all supported UI locale catalogs cover direct UI literals and the current settings template', () => {
  const keys = Object.keys(catalogs.en).sort();
  for (const lang of locales) {
    const dict = catalogs[lang];
    assert.deepEqual(Object.keys(dict).sort(), keys, lang);
    for (const key of keys) assert.deepEqual(placeholders(dict[key]), placeholders(catalogs.en[key]), lang+': '+key);
    for (const msg of fixtureStrings) assert.ok(Object.hasOwn(dict,pdTranslationKey(msg)),lang+': '+msg);
    for (const match of source.matchAll(/\b(?:pdT|label)\(\s*(['"])((?:\\.|(?!\1)[^\\\n])*)\1\s*\)/g)) {
      const literal = new Function('return '+match[1]+match[2]+match[1])();
      assert.ok(Object.hasOwn(dict,pdTranslationKey(literal)),lang+': '+literal);
    }
    assert.ok(Object.hasOwn(dict,settingsKey),lang+': current settings HTML must have a translation');
    assert.deepEqual(placeholders(dict[settingsKey]),placeholders(template),lang);
    assert.deepEqual(structure(dict[settingsKey]),structure(template),lang);
  }
});

test('SillyTavern locale selects localized messages and current settings HTML without changing values or prompts', async () => {
  const savedFetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      const name = String(url).match(/\/i18n\/([^/]+)\.json$/)?.[1];
      return {ok: !!catalogs[name], json: async()=>catalogs[name]};
    };
    for (const [host,lang] of [['en','en'],['ko-kr','ko'],['ko_KR','ko'],['ja-jp','ja'],['fr-ca','fr'],['es-mx','es'],['zh-Hans-CN','zh-cn'],['zh-Hant-HK','zh-tw'],['de-de','en']]) {
      let nativeLocale;
      await initPdI18n({getCurrentLocale:()=>host,addLocaleData:code=>{nativeLocale=code;}});
      assert.equal(getUiLocale(),host.toLowerCase());
      assert.equal(nativeLocale,host.toLowerCase());
      const dict = catalogs[lang];
      for (const msg of fixtureStrings) assert.equal(pdT(msg),dict[pdTranslationKey(msg)],host+': '+msg);
      const html = renderSettings(pdUi,pdT);
      assert.ok(html.includes('id="pd-input-global-prompt"'),host);
      assert.ok(html.includes('id="pd-global-prompt"'),host);
      assert.ok(!html.includes('id="pd-reset-prompt"'),host);
      assert.ok(html.includes('CHARACTER_FIXTURE'),host);
      assert.ok(html.includes('PROMPT_FIXTURE'),host);
      assert.ok(html.includes('PROFILE_OPTIONS'),host);
      assert.ok(html.includes('LANGUAGE_OPTIONS'),host);
      const label = dict[settingsKey].match(/<label>([^<]+)<\/label>/)[1];
      assert.ok(html.includes('<label>'+label+'</label>'),host+': '+label);
      assert.ok(!html.includes('$'+'{'+'0}'),host+': unresolved placeholder');
    }
  } finally { globalThis.fetch = savedFetch; }
});

test('requested toast wording remains localized and only automatic settings success notices are removed', () => {
  const requested = [
  "입력문을 번역하는 중입니다.",
  "교정할 부분이 거의 없습니다. 천재.",
  "교정 표현을 노트에 저장했습니다. 파이팅!",
  "메시지를 번역하는 중입니다.",
  "재번역하는 중...",
  "메시지 번역이 완료되었습니다.",
  "메시지 재번역 완료!",
  "번역 중 메시지나 채팅이 바뀌어 도착한 결과를 적용하지 않았습니다... 좀 기다리시지...",
  "현재 화면에서 번역할 메시지를 찾지 못했습니다."
];
  for (const message of requested) {
    assert.ok(source.includes("pdT('" + message + "')"), message);
    assert.equal(catalogs.ko[pdTranslationKey(message)], message);
    for (const lang of locales) assert.ok(Object.hasOwn(catalogs[lang], pdTranslationKey(message)), lang + ': ' + message);
  }
  for (const message of ['새 메시지를 자동 번역하는 중입니다.', '새 메시지를 자동 번역했습니다.']) {
    assert.ok(source.includes("pdT('" + message + "')"), message);
    for (const lang of locales) assert.ok(Object.hasOwn(catalogs[lang], pdTranslationKey(message)), lang + ': ' + message);
  }
  for (const message of ["앱 글씨 크기를 저장했습니다.","수집할 표현 수준을 저장했습니다.","쪽지 시험 단계를 저장했습니다.","쪽지 시험 개수를 저장했습니다."]) {
    assert.ok(!source.includes("pdT('" + message + "')"), message);
  }
  for (const key of ['fontSize', 'repeatDifficulty', 'quizDifficulty', 'quizCount']) {
    assert.match(source, new RegExp('settings\\.' + key + '\\s*='));
  }
});
