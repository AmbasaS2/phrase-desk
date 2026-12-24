import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { pdTranslationKey } from './pd-i18n.js';

const source=fs.readFileSync(new URL('./index.js',import.meta.url),'utf8');
const css=fs.readFileSync(new URL('./style.css',import.meta.url),'utf8');
const extract=(a,b)=>source.slice(source.indexOf('function '+a+'('),source.indexOf('function '+b+'('));
const snippet=extract('openQuickMenu','noteContextKey');
const placement=extract('selectionActionMenuPosition','selectionPayloadStillCurrent');
const viewport=extract('visibleViewportBox','placeModalInViewport');
const template=snippet.match(/pdUi`([\s\S]+?)`/)[1].replace("${p?'':'disabled'}",'${0}');
const key=pdTranslationKey(template);
const order=['translate-all','retranslate-all','translate-last','save','repeat'];
test('quick menu localized templates contain the five actions in exact order',()=>{
 for(const lang of ['ko','en','ja','fr','es']){
  const dict=JSON.parse(fs.readFileSync(new URL('./i18n/'+lang+'.json',import.meta.url),'utf8'));
  const menu=dict[key];
  assert.ok(menu,lang);
  assert.deepEqual([...menu.matchAll(/<button[^>]+data-act="([^"]+)"/g)].map(x=>x[1]),order,lang);
  assert.ok(menu.includes('${0}'));
  assert.ok(menu.includes('pd-quick-menu-divider'));
 }
 assert.match(snippet,/translateRenderedChatFromSlash\(\)/);
 assert.match(snippet,/translateRenderedChatFromSlash\(\{ force:true \}\)/);
 assert.match(snippet,/runTranslationFromQuickMenu\(translateLastMessageFromSlash\)/);
});
const chrome=process.env.PHRASE_DESK_TEST_CHROME, jquery=process.env.PHRASE_DESK_TEST_JQUERY, playwright=process.env.PHRASE_DESK_TEST_PLAYWRIGHT;
test('real browser: Aa menu fits near anchor and dispatches existing functions only',{skip:!chrome||!jquery||!playwright},async()=>{
 const {chromium}=await import(pathToFileURL(playwright).href);
 const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox']});
 try{
  for(const lang of ['ko','en','fr']) {
   const dict=JSON.parse(fs.readFileSync(new URL('./i18n/'+lang+'.json',import.meta.url),'utf8'));
   const page=await browser.newPage({viewport:{width:390,height:844}});
   await page.setContent('<button id="aa" style="position:fixed;right:8px;bottom:16px;width:24px;height:26px">Aa</button>');
   await page.addStyleTag({content:css});
   await page.addScriptTag({path:jquery});
   await page.evaluate(({snippet,placement,viewport,tmpl})=>{
    window.calls=[]; window.selected=false;
    const pdUi=(parts,...values)=>tmpl.replace(/\$\{(\d+)\}/g,(_,i)=>values[i]);
    const getSelectionPayload=()=>window.selected?{text:'phrase'}:null;
    const translateRenderedChatFromSlash=(args={})=>window.calls.push(['all',!!args.force,document.querySelectorAll('.pd-menu').length]);
    const translateLastMessageFromSlash=()=>window.calls.push(['last',false,document.querySelectorAll('.pd-menu').length]);
    const openSaveModal=p=>window.calls.push(['save',p.text]);
    const keepPhraseDeskOpen=()=>{}, pdCaptureModalWork=()=>({}),pdModalWorkCurrent=()=>true,ensureLearningStorageReady=async()=>true;
    const openRepeatFinder=()=>window.calls.push(['repeat']);
    let lastQuickAnchor=null;
    eval(placement+'\n'+viewport+'\n'+snippet+'\nwindow.openQuickMenu=openQuickMenu;');
   },{snippet,placement,viewport,tmpl:dict[key]});
   for(const size of [{width:390,height:844},{width:1280,height:800},{width:844,height:390},{width:240,height:200}]){
    await page.setViewportSize(size);
    await page.evaluate(()=>openQuickMenu(document.querySelector('#aa')));
    const geometry=await page.evaluate(()=>{
     const a=document.querySelector('#aa').getBoundingClientRect(),m=document.querySelector('.pd-quick-menu').getBoundingClientRect();
     return {gap:a.top-m.bottom,left:m.left,right:m.right,top:m.top,bottom:m.bottom,width:innerWidth,height:innerHeight};
    });
    assert.ok(Math.abs(geometry.gap-6)<1.5,lang+' '+JSON.stringify(geometry));
    assert.ok(geometry.left>=7&&geometry.right<=geometry.width-7&&geometry.top>=7&&geometry.bottom<=geometry.height-7);
    assert.equal(await page.locator('.pd-quick-menu').count(),1);
    assert.deepEqual(await page.locator('.pd-quick-menu button').evaluateAll(bs=>bs.map(b=>b.dataset.act)),order);
   }
   await page.setViewportSize({width:390,height:844});
   for(const act of order.slice(0,3)){
    await page.evaluate(()=>openQuickMenu(document.querySelector('#aa')));
    await page.locator('.pd-quick-menu [data-act="'+act+'"]').click();
    assert.equal(await page.locator('.pd-quick-menu').count(),0);
   }
   assert.deepEqual(await page.evaluate(()=>calls),[['all',false,0],['all',true,0],['last',false,0]]);
   await page.evaluate(()=>openQuickMenu(document.querySelector('#aa')));
   assert.ok(await page.locator('[data-act=save]').isDisabled());
   await page.evaluate(()=>{selected=true;openQuickMenu(document.querySelector('#aa'))});
   await page.locator('[data-act=save]').click();
   await page.evaluate(()=>openQuickMenu(document.querySelector('#aa')));
   await page.locator('[data-act=repeat]').click();
   await page.waitForFunction(()=>calls.some(c=>c[0]==='repeat'));
   assert.deepEqual((await page.evaluate(()=>calls)).slice(3),[['save','phrase'],['repeat']]);
   // With the anchor near the top, the menu must open below instead.
   await page.evaluate(()=>{const a=document.querySelector('#aa');a.style.bottom='auto';a.style.top='12px';openQuickMenu(a)});
   assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('.pd-quick-menu').getBoundingClientRect().top-document.querySelector('#aa').getBoundingClientRect().bottom-6)<1.5));
   // Theme containing blocks can move a body-level fixed menu away from its
   // native composer anchor. Exercise the real composer row, not just a bare button.
   await page.evaluate(()=>{
    const aa=document.querySelector('#aa');
    aa.removeAttribute('style');
    aa.id='pd-study-open';
    aa.className='pd-input-btn pd-input-inline pd-aa interactable';
    const row=document.createElement('div');
    row.id='rightSendForm';
    row.style.cssText='position:fixed;right:10px;bottom:18px;display:flex;align-items:center;height:44px';
    document.body.append(row);
    row.append(aa);
    document.body.style.cssText='margin:0;min-height:100vh;transform:translateY(-28px)';
    openQuickMenu(aa);
   });
   for(const size of [{width:320,height:700},{width:390,height:844},{width:1280,height:800},{width:1440,height:1080}]){
    await page.setViewportSize(size);
    for(const zoom of [1,1.2,1.25]){
     const geometry=await page.evaluate(zoom=>{
      // A transformed body contains the fixed composer. Keep its rendered
      // dimensions within the viewport when zoom scales CSS viewport units.
      document.body.style.zoom=zoom;
      document.body.style.width=innerWidth/zoom+'px';
      document.body.style.minHeight=innerHeight/zoom+'px';
      const button=document.querySelector('#pd-study-open');
      openQuickMenu(button);
      const a=button.getBoundingClientRect(),m=document.querySelector('.pd-quick-menu').getBoundingClientRect();
      return {anchor:a.toJSON(),gap:a.top-m.bottom,left:m.left,right:m.right,top:m.top,bottom:m.bottom,width:innerWidth,height:innerHeight};
     },zoom);
     const a=geometry.anchor;
     assert.ok(a.left>=0&&a.top>=0&&a.right<=size.width&&a.bottom<=size.height,JSON.stringify(a));
     assert.ok(Math.abs(geometry.gap-6)<1.5,lang+' themed '+JSON.stringify(geometry));
     assert.ok(geometry.left>=7&&geometry.right<=geometry.width-7&&geometry.top>=7&&geometry.bottom<=geometry.height-7);
    }
   }
   // If the composer itself is pushed off screen, the menu must stay usable.
   const clipped=await page.evaluate(()=>{
    Object.assign(document.body.style,{zoom:'1.2',width:'auto',minHeight:'100vh'});
    const button=document.querySelector('#pd-study-open');
    openQuickMenu(button);
    const m=document.querySelector('.pd-quick-menu').getBoundingClientRect();
    return button.getBoundingClientRect().top>innerHeight && m.left>=7 && m.right<=innerWidth-7 && m.top>=7 && m.bottom<=innerHeight-7;
   });
   assert.ok(clipped);
   await page.close();
  }
 }finally{await browser.close()}
});

test('menu dispatch and measured anchor positioning without a browser dependency',async()=>{
 const calls=[],handlers={},style={},menu={
  0:{style:{setProperty:(k,v)=>style[k]=parseFloat(v)},offsetWidth:190,offsetHeight:178,
     getBoundingClientRect:()=>({left:style.left||0,top:style.top||0,width:190,height:178})}, appendTo(){return this},
  remove(){calls.push('closed')},
  find(selector){return{on(_event,fn){handlers[selector.match(/data-act="([^"]+)"/)[1]]=fn}}}
 };
 let selection=null;
 const $=v=>v==='.pd-menu'?{remove(){}}:menu;
 const pdUi=()=>'<menu>';
 const openQuick=new Function('$','pdUi','getSelectionPayload','visibleViewportBox','translateRenderedChatFromSlash','translateLastMessageFromSlash','openSaveModal','keepPhraseDeskOpen','pdCaptureModalWork','pdModalWorkCurrent','ensureLearningStorageReady','openRepeatFinder','setTimeout',
 'let lastQuickAnchor;\n'+placement+'\n'+snippet+'\nreturn openQuickMenu;')($,pdUi,()=>selection,()=>({left:0,top:0,width:390,height:844}),args=>calls.push(['all',!!args?.force]),()=>calls.push('last'),p=>calls.push(['save',p.text]),()=>{},()=>({}),()=>true,async()=>true,()=>calls.push('repeat'),fn=>fn());
 const anchor={getBoundingClientRect:()=>({left:358,right:382,width:24,top:802,bottom:828})};
 openQuick(anchor);
 assert.equal(style.top,618);assert.equal(style.left,192);
 assert.deepEqual(Object.keys(handlers),order);
 handlers['translate-all']();handlers['retranslate-all']();handlers['translate-last']();
 assert.deepEqual(calls,['closed',['all',false],'closed',['all',true],'closed','last']);
 selection={text:'test'};openQuick(anchor);handlers.save();await handlers.repeat();await Promise.resolve();
 assert.ok(calls.some(c=>Array.isArray(c)&&c[0]==='save'&&c[1]==='test'));assert.ok(calls.includes('repeat'));
});


test('rendered origin and scale preserve the Aa gap in themed composer layouts',()=>{
 const v={left:0,top:0,width:390,height:844};
 const position=new Function('visibleViewportBox',placement+'\n'+extract('positionQuickMenu','noteContextKey')+'\nreturn positionQuickMenu;')(()=>v);
 for(const viewport of [{width:390,height:844,left:0,top:0},{width:1280,height:800,left:0,top:0},{width:240,height:200,left:30,top:100}]){
  Object.assign(v,viewport);
  for(const scale of [1,1.2,0.9]) for(const naturalHeight of [178,178.4]){
   for(const offset of [0,-28,35]){
    const style={};
    // Model the rendered box, including a transformed or zoomed containing block.
    const box={
     style:{setProperty:(k,val)=>style[k]=parseFloat(val)},
     get offsetWidth(){return style.width},
     get offsetHeight(){return Math.round(Math.min(naturalHeight,style['max-height']))},
     getBoundingClientRect(){
      const left=offset+(style.left||0)*scale,top=offset+(style.top||0)*scale;
      const width=this.offsetWidth*scale,height=Math.min(naturalHeight,style['max-height'])*scale;
      return {left,top,width,height,right:left+width,bottom:top+height};
     }
    };
    const a={top:v.top+v.height-42,bottom:v.top+v.height-14,right:v.left+v.width-10};
    position(box,{getBoundingClientRect:()=>a});
    const r=box.getBoundingClientRect();
    assert.ok(Math.abs(a.top-r.bottom-6)<0.01,JSON.stringify({r,a,scale,offset}));
    assert.ok(r.left>=v.left+7.99&&r.right<=v.left+v.width-7.99&&r.top>=v.top+7.99&&r.bottom<=v.top+v.height-7.99);
   }
  }
 }
});

test('Aa opens on every desktop right-click, including legacy mouse events, while mobile holds remain single-action',()=>{
 const start=source.indexOf("  $(document).off('pointerdown.phraseDeskInputRetranslate')");
 const end=source.indexOf("  globalThis[Symbol.for('phrase-desk.selection-sync.v1')]",start);
 assert.ok(start>=0 && end>start);
 const handlers=source.slice(start,end), callbacks={}, doc={};
 const $=v=>{assert.equal(v,doc);return {off(){return this},on(names,selector,fn){
  if(selector.includes('#pd-study-open')) for(const name of names.split(' ')) callbacks[name.split('.')[0]]=fn;
  return this;
 }}};
 let pending=null, opens=0, previews=0, retranslates=0;
 const holds=new WeakSet();
 const aa={id:'pd-study-open',isConnected:true,classList:{add(){},remove(){},contains(){return false}}};
 const clickCode=source.slice(source.indexOf("    const study = t.closest?.('#pd-study-open');"),source.indexOf("    if ($(t).closest('#pd-extension-menu-button')"));
 const previewClick=new Function('pdStudyLongPressedButtons','pdToggleOriginalPreviews','$','t','e',clickCode);
 const click=()=>previewClick(holds,()=>previews++,()=>({remove(){}}),{closest:()=>aa},{preventDefault(){},stopPropagation(){},originalEvent:{detail:1}});
 new Function('$','document','setTimeout','clearTimeout','toggleInputTranslation','pdStudyLongPressedButtons','openQuickMenu','messageLongPressedButtons','translateMessageFromButton',
  'let inputLongPressTimer=null,inputLongPressFired=false,inputBusy=false,messageLongPressTimer=null;\n'+handlers)
  ($,doc,fn=>{pending=fn;return 1},()=>{pending=null},()=>{},holds,()=>opens++,new WeakSet(),()=>retranslates++);
 const event=(pointerType,button=0)=>({button,originalEvent:{pointerType,isPrimary:true},preventDefault(){}});
 for(const type of ['mouse',undefined]){
  for(let i=0;i<4;i++){
   const old=opens;
   callbacks.pointerdown.call(aa,event(type,2));
   callbacks.pointerup.call(aa);
   callbacks.contextmenu.call(aa,event(type,2));
   assert.equal(opens,old+1,'every right-click must open');
   assert.equal(pending,null);
  }
 }
 // A context-menu request with a declared desktop pointer does not depend on pointerdown.
 for(let i=0;i<2;i++){const old=opens;callbacks.contextmenu.call(aa,event('mouse',2));assert.equal(opens,old+1)}
 assert.equal(previews,0);
 callbacks.pointerdown.call(aa,event('mouse'));callbacks.pointerup.call(aa);click();
 assert.equal(previews,1,'regular left click still toggles original preview');
 for(const type of ['touch','pen',undefined]){
  for(const nativeFirst of [true,false]){
   const old=opens;
   callbacks.pointerdown.call(aa,event(type));
   if(!nativeFirst) pending();
   callbacks.contextmenu.call(aa,event(type));
   callbacks.contextmenu.call(aa,event(type));
   callbacks.pointerup.call(aa);
   click();
   assert.equal(opens,old+1,'hold and native contextmenu share one action');
   assert.equal(previews,1,'a hold cannot toggle preview on release');
  }
 }
 callbacks.pointerdown.call(aa,event('touch'));callbacks.pointercancel.call(aa);
 assert.equal(pending,null);
 callbacks.pointerdown.call(aa,event('touch'));callbacks.pointerup.call(aa);click();
 assert.equal(previews,2,'a tap after hold or cancellation remains usable');
 assert.equal(retranslates,0);
});
