import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Execute the actual functions from index.js with isolated, deterministic ST/API doubles.
// This is a logic regression suite, not a live SillyTavern/browser integration test.
const source = readFileSync(new URL('./index.js', import.meta.url),'utf8');
const storage = readFileSync(new URL('./pd-learning-storage.js', import.meta.url),'utf8');
const cases = [
  {
    "name": "composer draft changes are safe and the empty-input recovery is preserved",
    "ranges": [
      [
        "async function toggleInputTranslation(",
        "function readComposerText("
      ]
    ],
    "pre": "let inputSession=null,inputBusy=false,inputTranslationController=null,inputTranslationRunId=0,inputCorrectionRunId=0,inputCorrectionController=null,inputCorrectionBusy=false,inputCorrectionBypassUntil=0;let chat='A';const field={value:'original',isConnected:true};const chain={0:field,val:()=>field.value,first(){return this},addClass(){return this},removeClass(){return this},attr(){return this}};const $=()=>chain,pdCaptureChatWork=()=>chat,pdChatWorkCurrent=x=>x===chat,toast=()=>{},pdT=x=>x,pdUi=String.raw,norm=x=>x.trim(),hash=x=>x,logDebug=()=>{},setTextArea=(f,v)=>f.value=v,abortQuietly=c=>c?.abort();let resolve;const translateInputToEnglish=()=>new Promise(r=>resolve=r),cancelInputTranslationSilently=()=>{};const e={preventDefault(){},stopPropagation(){}};",
    "body": "let job=toggleInputTranslation(e);field.value='new draft';resolve('translated');await job;assert(field.value==='new draft','new draft lost');field.value='original';job=toggleInputTranslation(e);resolve('translated');await job;assert(field.value==='translated','normal translation failed');await toggleInputTranslation(e);assert(field.value==='original','toggle source failed');await toggleInputTranslation(e);assert(field.value==='translated','toggle result failed');field.value='';await toggleInputTranslation(e);assert(field.value==='original','blank restore failed');field.value='second';job=toggleInputTranslation(e);chat='B';field.value='B draft';resolve('stale');await job;assert(field.value==='B draft','chat changed draft lost');"
  },
  {
    "name": "correction blocks repeated send clicks and rejects a stale result",
    "ranges": [
      [
        "function pdCaptureComposerWork(",
        "function buildInputCorrectionPrompt("
      ],
      [
        "async function launchInputCorrection(",
        "function messagePayloadFromTarget("
      ]
    ],
    "pre": "let inputCorrectionBusy=false,inputCorrectionBypassUntil=0,inputCorrectionController=null,inputCorrectionRunId=0,pdModalGeneration=0,chat='A',modal=null;let settings={inputCorrection:true,profile:'p'};const field={value:'first draft',isConnected:true};const ctx={ConnectionManagerRequestService:{sendRequest(){}}},window={},document={removeEventListener(){},addEventListener(){}},$=()=>({0:field,first(){return this},closest:()=>({length:1}),val:()=>field.value}),pdCaptureChatWork=()=>chat,pdChatWorkCurrent=x=>x===chat,studyLanguage=()=>({valid:true,code:'en'}),textLanguageStats=()=>({letters:10,hasScriptRule:true,targetLetters:10,otherLetters:0}),toast=()=>{},pdT=x=>x,norm=x=>x.trim(),buildInputCorrectionPrompt=x=>x,parseInputCorrectionResult=(raw,original)=>({suggested:raw||original}),showInputCorrectionModal=(original,parsed)=>modal={chat,original,parsed};let resolve;const callAI=()=>new Promise(r=>resolve=r);",
    "body": "setupInputCorrectionInterceptors();const e=()=>({target:{},prevented:false,preventDefault(){this.prevented=true},stopPropagation(){},stopImmediatePropagation(){}});const first=e(),second=e();window.__pdInputCorrectionClickHandler(first);window.__pdInputCorrectionClickHandler(second);assert(first.prevented&&second.prevented,'double click escaped');chat='B';field.value='new draft';resolve('corrected');await Promise.resolve();await Promise.resolve();assert(!modal,'stale correction opened');"
  },
  {
    "name": "reset releases the write lock after both success and failure",
    "ranges": [
      [
        "function learningEditsReady(",
        "function learningStorageMarker("
      ],
      [
        "async function resetLearningData(",
        "function dateKey("
      ]
    ],
    "pre": "let settings={notebook:['one']},learningMode='file',learningInitialization=null,learningImportBusy=false,learningSaveQueue=Promise.resolve();const PD_LEARNING_KEYS=['notebook'];let fail=false;const toast=()=>{},pdT=x=>x,confirm=()=>true,queueLearningSnapshot=async()=>{if(fail)throw Error('mock fail')},applyLearningData=d=>Object.assign(settings,d),renderNotebook=()=>{},updateSavedCount=()=>{},closeModals=()=>{},saveSettings=()=>{},console={error(){}};",
    "body": "await resetLearningData();assert(ensureLearningWritable()&&settings.notebook.length===0,'success locked');settings.notebook=['new'];fail=true;await resetLearningData();assert(ensureLearningWritable()&&settings.notebook[0]==='new','failure corrupted');"
  },
  {
    "name": "batch translation never targets another chat",
    "ranges": [
      [
        "async function translateRenderedChatFromSlash(",
        "function lastMessagePayloadForSlash("
      ]
    ],
    "pre": "let live={chat:[{mes:'A0'},{mes:'A1'}]},chatTranslateBusy=false,messageBusy=false,chatTranslateCancelRequested=false;const pdCaptureChatWork=()=>live,pdChatWorkCurrent=x=>x===live,pdCaptureMessageWork=p=>({scope:live,p}),pdMessageWorkCurrent=w=>w.scope===live&&live.chat[w.p.idx]===w.p.msg,toast=()=>{},pdT=x=>x,pdUi=String.raw,requireTranslationReady=()=>true,isSlashTruthy=()=>false,payloadAlreadyTranslatedOnScreen=()=>false,logDebug=()=>{},pdResumeAutoTranslationJobs=()=>{},renderedChatMessagePayloads=()=>live.chat.map((msg,idx)=>({msg,idx})),processed=[];const translateMessagePayload=async p=>{processed.push(p.msg.mes);live={chat:[{mes:'B0'},{mes:'B1'}]};return {status:'processed'}};",
    "body": "const result=await translateRenderedChatFromSlash();assert(processed.join(',')==='A0'&&result.includes('cancelled'),'batch switched chat');"
  },
  {
    "name": "blur reveal is independent per chat, swipe and expression",
    "ranges": [
      [
        "function bilingualRootMessageKey(",
        "function bilingualVisibleKey("
      ]
    ],
    "pre": "const bilingualRevealState=new Map(),logDebug=()=>{},hash=x=>x,pdSwipeId=m=>String(m?.swipe_id);let chat='A',msg={mes:'source',swipe_id:0};const liveContext=()=>({chat:[msg]}),currentChatKey=()=>chat;const create=(text='word')=>{const span={textContent:text,attrs:{},setAttribute(k,v){this.attrs[k]=v},classList:{toggle(k,v){span.revealed=v}}};return {span,el:{closest:()=>({getAttribute:k=>k==='mesid'?'0':null}),querySelectorAll:()=>[span]}}};",
    "body": "let a=create();applyBilingualRevealState(a.el);bilingualRevealState.set(a.span.attrs['data-pd-blur-key'],true);let same=create();applyBilingualRevealState(same.el);assert(same.span.revealed,'same reveal lost');chat='B';let b=create();applyBilingualRevealState(b.el);assert(!b.span.revealed,'chat reveal leaked');chat='A';msg.swipe_id=1;let c=create();applyBilingualRevealState(c.el);assert(!c.span.revealed,'swipe reveal leaked');msg.swipe_id=0;let d=create('different');applyBilingualRevealState(d.el);assert(!d.span.revealed,'expression reveal leaked');"
  },
  {
    "name": "foreign display and original data survive cleanup and an explicit PD overlay",
    "ranges": [
      [
        "function pdDisplayStamp(",
        "function clearPhraseDeskCacheFromMessage("
      ]
    ],
    "pre": "const hash=x=>x,pickCachedMessageTranslation=()=>({text:''}),displayTranslationText=x=>x;",
    "body": "let extra={phraseDesk:{original:'A'},display_text:'foreign',original_mes:'foreign original',unrelated:1};clearPhraseDeskCacheFromExtra(extra);assert(extra.display_text==='foreign'&&extra.original_mes==='foreign original'&&extra.unrelated===1,'foreign data lost');extra={display_text:'foreign',original_mes:'foreign original'};pdSetDisplay(extra,'ours');assert(extra.display_text==='ours','own display not set');pdClearDisplay(extra);assert(extra.display_text==='foreign','foreign not restored');pdSetDisplay(extra,'ours');extra.display_text='foreign changed';pdClearDisplay(extra);assert(extra.display_text==='foreign changed','new foreign lost');extra={phraseDesk:{activeMode:'full',translations:{full:'old'}},display_text:'old',phraseDeskOriginal:'source',original_mes:'source'};clearPhraseDeskCacheFromExtra(extra);assert(!extra.display_text&&!extra.original_mes,'legacy cache not cleaned');"
  },
  {
    "name": "busy automatic jobs resume exactly once without timer polling",
    "ranges": [
      [
        "function pdResumeAutoTranslationJobs(",
        "function canonicalMessageSourceAfterUpdate("
      ]
    ],
    "pre": "let settings={autoMode:'both'},autoTranslateLock=false,chatTranslateBusy=false,messageBusy=true,pdDisplayMutationDepth=0;const pdAutoTranslationJobs=new Map(),autoTranslatedMessageKeys=new Set();let calls=0,callbacks=[];const shouldAutoTranslateRole=()=>true,pdCaptureMessageWork=p=>({idx:p.idx,msg:p.msg,swipe:'0'}),pdMessageWorkCurrent=()=>true,setTimeout=f=>{callbacks.push(f);return callbacks.length},clearTimeout=()=>{},logDebug=()=>{},stableAutoTranslationPayload=async job=>({payload:{idx:job.idx,msg:job.msg},source:job.msg.mes}),messageSourceText=x=>x,pdCurrentRawMessageSource=m=>m.mes,messageRole=()=> 'char',messageStableKey=p=>String(p.idx),phraseDeskCacheMatchesSource=()=>false,pdButtonHasSavedTranslation=()=>false,hash=x=>x,queueMessageButtonHydration=()=>{},translateMessagePayload=async()=>{calls++},variantForPayload=()=>({state:{canonical:true}}),pickCachedMessageTranslation=()=>({text:''}),translationCacheKey=x=>x;",
    "body": "const p={idx:1,msg:{mes:'new'}};maybeAutoTranslateRenderedMessage('char',[],p);maybeAutoTranslateRenderedMessage('char',[],p);assert(callbacks.length===1,'duplicate timer');callbacks.shift()();assert(calls===0&&pdAutoTranslationJobs.size===1,'busy discarded job');messageBusy=false;pdResumeAutoTranslationJobs();for(let i=0;i<8;i++)await Promise.resolve();assert(calls===1&&pdAutoTranslationJobs.size===0&&callbacks.length===0,'deferred job not drained once');pdDisplayMutationDepth=1;maybeAutoTranslateRenderedMessage('char',[],{idx:2,msg:{mes:'self-render'}});assert(callbacks.length===0,'self-render starts new job');"
  },
  {
    "name": "same-browser writes serialize and each device has an independent recovery snapshot",
    "storage": true,
    "pre": "const structuredClone=v=>JSON.parse(JSON.stringify(v));",
    "body": "const clone=structuredClone;let files=new Map();const response=v=>({ok:true,json:async()=>clone(v)});const request=async(url,o)=>{const b=o.body?JSON.parse(o.body):null;if(url==='/api/files/verify')return response(Object.fromEntries(b.urls.map(p=>[p,files.has(p)])));if(url==='/api/files/upload'){const path='/user/files/'+b.name;files.set(path,JSON.parse(b.data));return response({path});}if(o.method==='GET')return response(files.get(url));throw Error(url);};const encode=async v=>JSON.stringify(v);let tail=Promise.resolve();const locks={request(name,fn){const p=tail.then(fn);tail=p.catch(()=>{});return p;}};const data=n=>Object.fromEntries(PD_LEARNING_KEYS.map(k=>[k,k==='notebook'?[n]:[]]));const a=createPhraseDeskLearningStore({request,encode,recoveryId:'device-a-123456',locks}),b=createPhraseDeskLearningStore({request,encode,recoveryId:'device-b-123456',locks});const both=await Promise.allSettled([a.write(data('A'),0),b.write(data('B'),0)]);assert(both.filter(x=>x.status==='fulfilled').length===1,'same-origin lock failed');assert(files.get(PD_LEARNING_FILE_PATH).data.notebook[0]==='A','main wrong');assert(files.get('/user/files/phrase-desk-learning-recovery-device-a-123456.json').notebook[0]==='A','recovery absent');await b.write(data('B'),1);assert(files.get('/user/files/phrase-desk-learning-recovery-device-a-123456.json').notebook[0]==='A','prior device backup lost');assert(files.get('/user/files/phrase-desk-learning-recovery-device-b-123456.json').notebook[0]==='B','new device backup absent');assert((await b.read()).revision===2,'wrong revision');"
  },
  {
    "name": "closed modal or changed chat invalidates async study work",
    "ranges": [
      [
        "function pdCaptureModalWork(",
        "function visibleViewportBox("
      ]
    ],
    "pre": "let pdModalGeneration=1,chat='A';const pdCaptureChatWork=()=>chat,pdChatWorkCurrent=x=>x===chat;",
    "body": "let a=pdCaptureModalWork(true);assert(pdModalWorkCurrent(a),'new work not current');chat='B';assert(!pdModalWorkCurrent(a),'stale chat still current');a=pdCaptureModalWork();pdModalGeneration++;assert(!pdModalWorkCurrent(a),'closed dialog still current');"
  }
];
const extract = (a,b)=>{const start=source.indexOf(a),end=source.indexOf(b,start+1);if(start<0||end<0)throw Error("Missing source range: "+a);return source.slice(start,end);};
const assemble = c=>[c.pre,c.storage?storage.replace(/^export /gm,""):c.ranges.map(([a,b])=>extract(a,b)).join("\n"),c.body].join("\n");
for (const c of cases) test(c.name, async()=> {
  await new Function("assert","return (async()=>{"+assemble(c)+"})()")((x,m)=>assert.ok(x,m));
});
test('no additional MutationObserver or polling interval is added',()=>{
  assert.equal((source.match(/new MutationObserver\(/g)||[]).length,2);
  assert.equal((source.match(/\bsetInterval\(/g)||[]).length,0);
});
