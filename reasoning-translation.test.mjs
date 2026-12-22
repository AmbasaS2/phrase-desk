import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const start = source.indexOf('const pdReasoningViews = new WeakMap();');
const end = source.indexOf('// Aa is a temporary display-only snapshot', start);
assert.ok(start >= 0 && end > start);
const previews = new Map();
const state = { calls:[], saves:[], warnings:[], formats:[], events:[], resumed:0, language:'ko', engine:'profile', current:true, reply:'Translated reasoning.' };
const settings = {translateReasoning:false,chatMaxTokens:1200};
function textNode(text) { return { textContent:text }; }
function container(nodes = []) {
  return {
    childNodes:nodes,
    get firstChild(){ return this.childNodes[0] || null; },
    get lastChild(){ return this.childNodes.at(-1) || null; },
    append(child) {
      if (child.childNodes) {
        this.childNodes.push(...child.childNodes);
        child.childNodes.length = 0;
      } else {
        for (const owner of owners) {
          const index = owner.childNodes.indexOf(child);
          if (index >= 0) owner.childNodes.splice(index,1);
        }
        this.childNodes.push(child);
      }
    },
    replaceChildren(...nodes) { this.childNodes.length=0; nodes.forEach(node=>this.append(node)); },
    set innerHTML(value){ this.childNodes = value ? [textNode(value)] : []; },
    get innerHTML(){return this.childNodes.map(n=>n.textContent).join('');}
  };
}
const owners = [];
const doc = {
  createElement(tag) {
    assert.equal(tag,'template');
    const content = container();
    return { content, set innerHTML(value){content.innerHTML=value;} };
  },
  createDocumentFragment(){const result=container();owners.push(result);return result;},
  addEventListener(...args){state.events.push(['add',args[0],args[2]]);},
  removeEventListener(...args){state.events.push(['remove',args[0],args[2]]);}
};
const ctx = {messageFormatting(text,name,system,user,idx,options,reasoning){
  state.formats.push({text,idx,reasoning}); return text;
}};
const button={addClass(){return this;},removeClass(){return this;},attr(){return this;},find(){return this;},first(){return this;}};
const api = new Function('settings','document','ctx','window','pdOriginalPreviews','state','button',
  'let messageBusy=false, messageTranslationRunId=0, messageTranslationController=null, activeMessageTranslationButton=null;\n' +
  'const pdSwipeId=msg=>msg.swipe_id==null?null:String(msg.swipe_id);\n' +
  'const pdDisplayStamp=s=>s.length+":"+s; const cacheLanguageKey=k=>k;\n' +
  'const persistChatCache=reason=>state.saves.push(reason); const fallbackMessageHtml=s=>s;\n' +
  'const pdButtonHasSavedTranslation=msg=>!!msg.extra.display_text && msg.extra.phraseDesk.showing;\n' +
  'const pdOwnsDisplay=extra=>!!extra.display_text; const pdCaptureMessageWork=p=>p&&({msg:p.msg,idx:p.idx,mes:p.mes,swipe:pdSwipeId(p.msg)});\n' +
  'const pdMessageWorkCurrent=w=>!!w&&state.current&&pdSwipeId(w.msg)===w.swipe; const pdMountedMessageForWork=w=>w.mes;\n' +
  'const pdCurrentSwipeSlot=msg=>({hasId:msg.swipe_id!=null,exists:msg.swipe_id==null||!!msg.swipes?.[msg.swipe_id]});\n' +
  'const targetLanguage=()=>({key:state.language,code:state.language,name:state.language,valid:true}); const translationEngineKey=()=>state.engine;\n' +
  'const $=()=>button; const pdT=s=>s; const logDebug=()=>{}; const toast=(text)=>state.warnings.push(text); const pdResumeAutoTranslationJobs=()=>state.resumed++;\n' +
  'const normalizeTranslatedDoubleQuotes=s=>s.replace(/[“”]/g, String.fromCharCode(34));\n' +
  'async function callAI(prompt,maxTokens,meta){state.calls.push({engine:"profile",prompt,maxTokens,meta});return typeof state.reply==="function"?await state.reply(meta):state.reply;}\n' +
  'async function translateViaGoogleSimple(text,target,signal){state.calls.push({engine:"google",text,target,signal});return typeof state.reply==="function"?await state.reply({signal}):state.reply;}\n' +
  source.slice(start,end) +
  '\nreturn {pdReasoningCacheFor,pdReasoningCachedText,pdStoreReasoningTranslation,pdDiscardStaleReasoningCache,pdSyncReasoningDisplay,pdSetReasoningOpenHook,pdTranslateReasoningForPayload,pdReasoningViews,isBusy:()=>messageBusy,cancel:()=>{messageTranslationRunId++;messageTranslationController?.abort();messageBusy=false;}};'
)(settings,doc,ctx,{},previews,state,button);
function message(reasoning='Original reasoning.', swipe=0) {
  const extra={reasoning,display_text:'BODY TRANSLATION',phraseDesk:{showing:true,activeMode:'ko'}};
  const msg={mes:'BODY ORIGINAL',swipe_id:swipe,swipes:['BODY ORIGINAL','OTHER BODY'],extra,
    swipe_info:[{extra:{reasoning:swipe===0?reasoning:'previous reasoning'}},{extra:{reasoning:swipe===1?reasoning:'other reasoning'}}]};
  return msg;
}
function mounted(msg, open=false) {
  const original=textNode(msg.extra.reasoning), content=container([original]);owners.push(content);
  const details={open,dataset:{state:'done'},editing:false,querySelector(sel){return sel==='.mes_reasoning'?content:sel==='.reasoning_edit_textarea'&&this.editing?{}:null;}};
  const mes={isConnected:true,querySelector(sel){if(sel==='details.mes_reasoning_details')return details;if(sel.includes('data-state="thinking"'))return details.editing||details.dataset.state==='thinking'?{}:null;return null;}};
  return {mes,details,content,original};
}
const msg=message(), view=mounted(msg), payload={msg,idx:0,mes:view.mes};
assert.equal(await api.pdTranslateReasoningForPayload(payload),false,'default OFF');
assert.equal(state.calls.length,0);
assert.equal(state.saves.length,0);
assert.equal(api.pdSyncReasoningDisplay(view.mes,msg,0),false);
assert.equal(state.formats.length,0);
api.pdSetReasoningOpenHook(false);
assert.deepEqual(state.events,[['remove','toggle',true]]);
settings.translateReasoning=true;
api.pdSetReasoningOpenHook(true);
assert.deepEqual(state.events.slice(-2),[['remove','toggle',true],['add','toggle',true]]);
assert.equal(await api.pdTranslateReasoningForPayload(payload),true);
assert.equal(state.calls.length,1);
assert.equal(state.calls[0].maxTokens,1200);
assert.ok(state.calls[0].prompt.includes('<source_text>\nOriginal reasoning.\n</source_text>'));
assert.ok(!state.calls[0].prompt.includes('BODY ORIGINAL'));
assert.equal(state.calls[0].meta.kind,'reasoning');
assert.equal(msg.extra.reasoning,'Original reasoning.');
assert.equal(msg.mes,'BODY ORIGINAL');
assert.equal(msg.extra.display_text,'BODY TRANSLATION');
assert.equal(msg.extra.reasoning_display_text,undefined);
assert.equal(msg.swipe_info[0].extra.phraseDeskReasoning.translations.ko,'Translated reasoning.');
assert.equal(msg.swipe_info[1].extra.phraseDeskReasoning,undefined);
assert.equal(state.formats.length,0,'closed boxes do not format');
assert.equal(view.content.firstChild,view.original);
assert.equal(await api.pdTranslateReasoningForPayload(payload),true,'reuse cache');
assert.equal(state.calls.length,1);
view.details.open=true;
assert.equal(api.pdSyncReasoningDisplay(view.mes,msg,0),true);
assert.equal(view.content.innerHTML,'Translated reasoning.');
assert.equal(state.formats.at(-1).reasoning,true);
assert.equal(view.details.open,true);
const firstTranslatedNode=view.content.firstChild;
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(view.content.firstChild,firstTranslatedNode,'do not repeat render');
previews.set(0,{});
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(view.content.firstChild,view.original,'Aa original restores native node');
assert.equal(view.details.open,true);
previews.delete(0);
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(view.content.innerHTML,'Translated reasoning.');
msg.extra.phraseDesk.showing=false;
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(view.content.firstChild,view.original,'globe original restores thinking');
msg.extra.phraseDesk.showing=true;
api.pdSyncReasoningDisplay(view.mes,msg,0);
settings.translateReasoning=false;
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(view.content.firstChild,view.original,'OFF restores original without dropping cache');
assert.ok(api.pdReasoningCacheFor(msg));
settings.translateReasoning=true;
msg.extra.reasoning_display_text='Other extension view';
view.content.innerHTML='Other extension view';
assert.equal(api.pdSyncReasoningDisplay(view.mes,msg,0),false);
assert.equal(view.content.innerHTML,'Other extension view');
delete msg.extra.reasoning_display_text;
view.content.innerHTML=msg.extra.reasoning;
api.pdSyncReasoningDisplay(view.mes,msg,0);
view.details.editing=true;
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(view.content.innerHTML,'Original reasoning.');
view.details.editing=false;
api.pdSyncReasoningDisplay(view.mes,msg,0);
msg.extra.reasoning='Edited reasoning';
view.content.innerHTML='Edited reasoning'; // native edit replaced the body
api.pdDiscardStaleReasoningCache(msg);
api.pdSyncReasoningDisplay(view.mes,msg,0);
assert.equal(api.pdReasoningCacheFor(msg),null);
assert.equal(msg.swipe_info[0].extra.phraseDeskReasoning,undefined);
assert.equal(view.content.innerHTML,'Edited reasoning');
assert.equal(msg.extra.display_text,'BODY TRANSLATION');
state.reply='Updated translation.';
assert.equal(await api.pdTranslateReasoningForPayload(payload),true);
assert.equal(state.calls.length,2);
assert.equal(view.content.innerHTML,'Updated translation.');
const originalCache=msg.extra.phraseDeskReasoning;
state.reply='';
assert.equal(await api.pdTranslateReasoningForPayload(payload,true),false,'force failure leaves existing cache');
assert.equal(msg.extra.phraseDeskReasoning,originalCache);
assert.equal(msg.extra.display_text,'BODY TRANSLATION');
assert.equal(view.content.innerHTML,'Updated translation.');
assert.equal(state.warnings.length,1);
assert.equal(api.isBusy(),false);
state.reply=()=>{msg.extra.reasoning='Changed while awaiting';return 'STALE TRANSLATION';};
assert.equal(await api.pdTranslateReasoningForPayload(payload,true),false);
assert.equal(msg.extra.phraseDeskReasoning,originalCache,'stale source not committed');
assert.equal(msg.extra.display_text,'BODY TRANSLATION');
msg.extra.reasoning='Edited reasoning';
state.reply=()=>{api.cancel();return 'CANCELLED';};
assert.equal(await api.pdTranslateReasoningForPayload(payload,true),false);
assert.equal(msg.extra.phraseDeskReasoning,originalCache);
assert.equal(api.isBusy(),false);
state.reply='Different swipe.';
msg.swipe_id=1;
assert.equal(api.pdReasoningCacheFor(msg),null,'do not reuse old swipe');
msg.extra.reasoning='other reasoning';
assert.equal(await api.pdTranslateReasoningForPayload(payload),true);
assert.equal(msg.swipe_info[1].extra.phraseDeskReasoning.translations.ko,'Different swipe.');
msg.swipe_id=0;
msg.extra.reasoning='Edited reasoning';
assert.equal(api.pdReasoningCacheFor(msg),null,'slot source changed before native sync');
msg.extra.phraseDeskReasoning=originalCache;
state.engine='google';state.language='ja';msg.extra.phraseDesk.activeMode='ja';state.reply='翻訳';
assert.equal(await api.pdTranslateReasoningForPayload(payload),true);
assert.equal(state.calls.at(-1).engine,'google');
assert.equal(state.calls.at(-1).text,'Edited reasoning');
assert.equal(state.calls.at(-1).target,'ja');
assert.equal(msg.extra.phraseDeskReasoning.translations.ko,'Updated translation.');
assert.equal(msg.extra.phraseDeskReasoning.translations.ja,'翻訳');
const noReason=message('');
const count=state.calls.length;
assert.equal(await api.pdTranslateReasoningForPayload({msg:noReason,idx:1,mes:mounted(noReason).mes}),false);
assert.equal(state.calls.length,count);
assert.match(source,/translateReasoning:\s*false/);
assert.match(source,/id="pd-translate-reasoning" type="checkbox"/);
assert.match(source,/if \(state\.showing\) await pdTranslateReasoningForPayload\(payload, false, options\)/);
assert.match(source,/pdOriginalPreviews\.set\(idx,[^\n]+\n\s*pdSyncReasoningDisplay\(mes, msg, idx\)/);
assert.match(source,/delete extra\.phraseDeskReasoning;/);
assert.match(source,/bind\('MESSAGE_REASONING_EDITED', ''\)/);
assert.match(source,/bind\('MESSAGE_REASONING_DELETED', ''\)/);
console.log('Phrase Desk optional reasoning translation regression checks passed.');
