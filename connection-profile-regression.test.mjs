import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
function extract(start, end) {
  const a = source.indexOf(start), b = source.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, start);
  return source.slice(a, b);
}
const create = new Function('document', 'settings', 'liveContext', 'pdT', 'Option',
  extract('function profiles() {', 'function requireProfile() {') + '\nreturn refreshProfileOptions;');

test('profile access reads live settings, updates only changed options and preserves missing IDs', () => {
  let replacements = 0;
  const select = {options: [], value: '', disabled: true, replaceChildren(...options) { this.options = options; this.value = options[0]?.value ?? ''; replacements++; }};
  const settings = {profile: 'a'};
  let context = {extensionSettings: {connectionManager: {profiles: [{id:'a',name:'Alpha'}]}}};
  const refresh = create({getElementById: () => select}, settings, () => context, x => x,
    function Option(text, value) { this.text = text; this.value = value; });
  refresh();
  assert.equal(select.value,'a');
  assert.equal(select.disabled,true);
  refresh();
  assert.equal(replacements,1);
  context = {extensionSettings: {connectionManager: {profiles: [{id:'a',name:'Renamed'},{id:'b',name:'<new>'}]}}};
  refresh();
  assert.deepEqual(select.options.map(o=>[o.value,o.text]),[['','연결 프로필 선택'],['a','Renamed'],['b','<new>']]);
  assert.equal(select.value,'a');
  context.extensionSettings.connectionManager.profiles = [];
  refresh();
  assert.equal(select.value,'a');
  assert.match(select.options[1].text,/찾을 수 없습니다/);
  assert.equal(settings.profile,'a');
  refresh();
  assert.equal(replacements,3);
  context.extensionSettings.connectionManager.profiles = [{id:'a',name:'Restored'}];
  refresh();
  assert.equal(select.options[1].text,'Restored');
  assert.equal(select.value,'a');
});
test('refresh is connected only to the local settings header and selector access', () => {
  assert.ok(source.includes(".on('click', refreshProfileOptions)"));
  assert.ok(source.includes(".on('pointerdown focus', refreshProfileOptions)"));
  const body = extract('function refreshProfileOptions() {','function requireProfile() {');
  assert.doesNotMatch(body,/MutationObserver|setInterval|setTimeout|saveSettings|reapplyVisible|sendRequest/);
});
