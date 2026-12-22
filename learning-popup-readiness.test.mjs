import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { identityUi } from './test-helpers.mjs';
const source=fs.readFileSync(new URL('./index.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)));

function savePopupHarness() {
  let release, ready=false, current=true, opened=0, writes=[];
  const active={ disabled:null, click:null, draft:'Draft survived readiness' };
  const button={
    prop(key,value){ if(key==='disabled') active.disabled=value; return this; },
    on(event,fn){ if(event==='click') active.click=fn; return this; },
    closest(){ return {}; },
  };
  const message={ insertBefore(){return this}, prop(){return this}, text(){return this} };
  const modal={ 0:{isConnected:true}, find(id){return id==='#pd-save-note'?button:{val:()=>id==='#pd-save-text'?active.draft:''};} };
  const context=vm.createContext({
    $:()=>message,pdUi:identityUi,pdT:s=>s,
    showModal(){opened++;return modal;},
    selectionPayloadStillCurrent:()=>true,
    esc:s=>s,noteLanguageOptions:()=>'',studyLanguage:()=>({key:'en',name:'English'}),targetLanguage:()=>({key:'ko',name:'Korean'}),
    pdCaptureModalWork:()=>({}),pdModalWorkCurrent:()=>current,
    learningEditsReady:()=>ready,
    ensureLearningStorageReady:()=>new Promise(resolve=>{release=resolve;}),
    addNote(note){writes.push(note.text);return note;}, closeModals(){current=false;modal[0].isConnected=false;},
    renderNotebook(){},toast(){},norm:s=>String(s??'').trim(),
  });
  const open=vm.runInContext(section('function learningPopupStatus(','function openEditNoteModal(')+'\nopenSaveModal;',context);
  return {open,active,writes,opened:()=>opened,resolve(value){ready=value;release(value);},
    close(){current=false;modal[0].isConnected=false;}};
}

test('save form opens before storage and enables the same draft only after readiness',async()=>{
  const h=savePopupHarness(),pending=h.open({text:'initial'});
  assert.equal(h.opened(),1);
  assert.equal(h.active.disabled,true);
  h.active.click();
  assert.deepEqual(h.writes,[]);
  h.resolve(true);
  await pending;
  assert.equal(h.active.disabled,false);
  h.active.click();
  assert.deepEqual(h.writes,['Draft survived readiness']);
});

test('late storage readiness cannot reactivate a closed save form',async()=>{
  const h=savePopupHarness(),pending=h.open();
  h.close();
  h.resolve(true);
  await pending;
  assert.equal(h.opened(),1);
  assert.equal(h.active.disabled,true);
  h.active.click();
  assert.deepEqual(h.writes,[]);
});
