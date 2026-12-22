import test from 'node:test';
import assert from 'node:assert/strict';
import {createSlothDebugLog, slothDebug} from './slothDebug.mjs';
import {readFileSync} from 'node:fs';
test('diagnostics bound storage, preserve review codes and drop arbitrary text',()=>{
    const log=createSlothDebugLog('example','1.0');
    log.record('translation.review',{issues:['numbers','private text'],sourceLength:5,raw:'private',error:'api secret',profileId:'private',message:'private'});
    log.record('translation.review',{issues:['numbers','private text'],sourceLength:5});
    const entry=log.get()[0];
    assert.equal(entry.count,2);
    assert.equal(entry.level,'warning');
    assert.deepEqual(entry.data.issues,['numbers']);
    assert.ok(!log.dump().includes('private'));
    assert.ok(!log.dump().includes('api secret'));
    entry.data.issues.push('secret');
    assert.deepEqual(log.get()[0].data.issues,['numbers']);
    for(let i=0;i<300;i++)log.record('work.done',{count:i});
    assert.equal(log.get().length,200);
    assert.ok(JSON.parse(log.dump()).discarded>0);
    log.clear();
    assert.equal(log.get().length,0);
});
test('diagnostics do not retain error messages or raw API response',()=>{
    const log=createSlothDebugLog('example','1');
    const error=new Error('secret response');
    error.status=429;
    log.error('request.failed',error,{prompt:'secret prompt'});
    assert.equal(log.get()[0].level,'error');
    assert.equal(log.get()[0].data.statusCode,429);
    assert.ok(!log.dump().includes('secret'));
});

// Keep the state-transition check dependency-free. The browser smoke test covers sizing.
test('debug popup is compact when empty, grows on refresh, and returns to empty on filter/clear',async()=>{
    class Element {
        constructor(tag){this.tagName=tag;this.children=[];this.style={};this.dataset={};this.attrs={};this.handlers={};this.classList={add(){},toggle(){}};}
        append(...children){this.children.push(...children);}
        setAttribute(k,v){this.attrs[k]=v;}
        addEventListener(k,fn){this.handlers[k]=fn;}
        closest(){return null;}
        focus(){}
        select(){}
        setSelectionRange(){}
        get isConnected(){return true;}
    }
    const doc={createElement:tag=>new Element(tag),createTextNode:text=>text,documentElement:{lang:'ko'},defaultView:{navigator:{language:'ko',clipboard:{writeText:async()=>{}}}}};
    const log=createSlothDebugLog('example','1');
    let content;
    class Popup {
        constructor(body){content=body;this.dlg=new Element('dialog');}
        async show(){}
    }
    const {openSlothDebugPopup}=await import('./slothDebug.mjs');
    await openSlothDebugPopup(log,{doc,getPopup:()=>({Popup,POPUP_TYPE:{TEXT:1}})});
    const childrenOf=(node)=>[node,...node.children.filter(x=>x instanceof Element).flatMap(childrenOf)];
    const all=childrenOf(content);
    const empty=all.find(e=>e.dataset.slothDebugEmpty);
    const output=all.find(e=>e.tagName==='textarea');
    const button=label=>all.find(e=>e.tagName==='button'&&e.textContent===label);
    const filter=level=>all.find(e=>e.dataset.slothDebugFilter===level);
    const isEmpty=()=>{assert.equal(empty.style.display,'flex');assert.equal(output.style.display,'none');assert.equal(output.value,'');};
    isEmpty();
    log.record('work.done',{count:1});
    // No background render is performed.
    isEmpty();
    button('새로고침').handlers.click();
    assert.equal(empty.style.display,'none');
    assert.equal(output.style.display,'block');
    assert.match(output.value,/work\.done/);
    filter('error').handlers.click();
    isEmpty();
    filter('all').handlers.click();
    assert.match(output.value,/work\.done/);
    button('로그 비우기').handlers.click();
    isEmpty();
    assert.equal(log.get().length,0);
});

test('API wrapper preserves its actual standard cause without inventing a provider code',()=>{
    const log=createSlothDebugLog('Phrase Desk','1.6.63');
    log.record('error',{promptLength:11176,error:new Error('API request failed',{cause:new Error('Bad Request')})});
    assert.deepEqual(log.get()[0].data,{promptLength:11176,errorName:'Error',statusCode:400,errorMessage:'Bad Request'});
});
test('records recognized status and code when provided, never raw response or credentials',()=>{
    const log=createSlothDebugLog('Phrase Desk','1.6.63');
    const cause=Object.assign(new Error('HTTP 400: {"error":{"code":"invalid_json","message":"PRIVATEXXX"}}'),{status:400,code:'invalid_json'});
    log.error('request.failed',new Error('API request failed',{cause}),{raw:'PRIVATEYYY',prompt:'PRIVATEZZZ'});
    const data=log.get()[0].data;
    assert.equal(data.statusCode,400);
    assert.equal(data.errorCode,'invalid_json');
    assert.equal(data.errorMessage,'Bad Request');
    assert.ok(!log.dump().includes('PRIVATE'));
});
test('error strings and empty responses retain only safe diagnostics',()=>{
    const log=createSlothDebugLog('Phrase Desk','1.6.63');
    log.record('error',{error:'API request failed: Bad Request'});
    log.record('error',{error:new Error('empty response')});
    log.record('error',{error:'unrecognized private prompt ABC123'});
    assert.equal(log.get()[0].data.statusCode,400);
    assert.equal(log.get()[1].data.errorMessage,'empty response');
    assert.equal(log.get()[2].data.errorMessage,'Unclassified error (details omitted)');
    assert.ok(!log.dump().includes('ABC123'));
});
test('cyclic causes remain bounded and arbitrary codes are excluded',()=>{
    const log=createSlothDebugLog('Phrase Desk','1.6.63');
    const error=Object.assign(new Error('secret text'),{code:'sk-secret-123'});
    error.cause=error;
    log.record('error',{error});
    assert.equal(log.get()[0].data.errorName,'Error');
    assert.ok(!log.dump().includes('secret'));
});
test('debug log version follows the runtime version and matches the manifest',()=>{
    const manifest=JSON.parse(readFileSync(new URL('./manifest.json',import.meta.url),'utf8'));
    const index=readFileSync(new URL('./index.js',import.meta.url),'utf8');
    const runtimeVersion=/const PD_VERSION = "([^"]+)";/.exec(index)?.[1];
    assert.equal(runtimeVersion,manifest.version);
    assert.match(index,/slothDebug\.setVersion\?\.\(PD_VERSION\);/);
    slothDebug.setVersion(runtimeVersion);
    slothDebug.record('boot',{version:runtimeVersion});
    const dump=JSON.parse(slothDebug.dump());
    assert.equal(dump.version,manifest.version);
    assert.equal(dump.logs.at(-1).data.version,manifest.version);
    slothDebug.clear();
});
