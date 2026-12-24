/**
 * Optional, local-only integration for a validated manual original/translation edit.
 * No event handlers, no polling, no API calls, and no dependency on Chat Kit.
 * Planning and validation are delegated to Phrase Desk's own canonical implementation.
 */
// Manual display corrections belong to the source variant and exact view.
export function applyManualDisplayEdit(state, mode, base, hash) {
    const patch=state?.manualDisplayEdits?.[mode];
    if(!patch||patch.baseHash!==hash(base)||patch.baseLength!==base.length||
        !Number.isSafeInteger(patch.start)||!Number.isSafeInteger(patch.end)||
        patch.start<0||patch.end<patch.start||patch.end>base.length||typeof patch.replacement!=='string')return base;
    return base.slice(0,patch.start)+patch.replacement+base.slice(patch.end);
}
function displayDifference(base,next,hash){
    if(base===next)return null;
    let start=0,end=base.length,tail=next.length;
    while(start<end&&start<tail&&base[start]===next[start])start++;
    while(end>start&&tail>start&&base[end-1]===next[tail-1]){end--;tail--;}
    return {baseHash:hash(base),baseLength:base.length,start,end,replacement:next.slice(start,tail)};
}
export function createPhraseDeskEditBridge(ops) {
    return Object.freeze({
        retranslate({message,source,button}){
            if(ops.busy?.()||typeof ops.retranslate!=='function'||ops.original(message)!==ops.normalizeSource(source))return false;
            return ops.retranslate({message,button});
        },
        displayEditInfo({message,source}){
            const root=message?.extra?.phraseDesk,original=ops.original(message);
            const state=root?.variants?.[ops.hash(original)]||root?.variants?.[root.activeKey]||root;
            const mode=state?.activeMode||root?.activeMode;
            if(!mode||!ops.ownsDisplay?.(message?.extra)||ops.normalizeSource(source)!==original||state.original!==original)return null;
            const patch=state.manualDisplayEdits?.[mode],picked=ops.pickBase(state,mode);
            if(!patch||!picked?.text)return null;
            const base=ops.display(picked.text,mode);
            if(applyManualDisplayEdit(state,mode,base,ops.hash)!==message.extra.display_text||base===message.extra.display_text)return null;
            return {base,patch:{...patch}};
        },
        prepareDisplay({message,source,display,nextDisplay}) {
            if(ops.busy?.()||typeof source!=='string'||typeof display!=='string'||
                typeof nextDisplay!=='string'||!nextDisplay.trim()||!ops.ownsDisplay?.(message?.extra))return null;
            const root=message.extra.phraseDesk,original=ops.original(message);
            const key=ops.hash(original),state=root?.variants?.[key]||root?.variants?.[root.activeKey]||root;
            const mode=state?.activeMode||root?.activeMode;
            if(!root||!mode||!original||ops.normalizeSource(source)!==original||state.original!==original||
                message.extra.display_text!==display)return null;
            const picked=ops.pick(state,mode),basePicked=ops.pickBase(state,mode);
            if(!picked?.text||!basePicked?.text||ops.display(picked.text,mode)!==display||
                ops.display(nextDisplay,mode)!==nextDisplay)return null;
            const base=ops.display(basePicked.text,mode);
            const cloned=ops.clone(root),existing=cloned.variants?.[key]||cloned.variants?.[root.activeKey];
            let next=existing?{...existing}:{
                original,originalHash:key,translations:{...state.translations},canonical:state.canonical,
                canonicals:{...state.canonicals},activeMode:mode,showing:true,source:state.source||'',
                manualDisplayEdits:state.manualDisplayEdits,
            };
            const edits={...next.manualDisplayEdits};
            delete edits[mode];
            if(Object.keys(edits).length)next.manualDisplayEdits=edits;else delete next.manualDisplayEdits;
            // Flat target-only caches have no alignment to preserve. Replace the
            // actual translation directly when the native projection verifies it.
            let direct=null;
            if(basePicked.legacy){
                direct={...next,translations:{...next.translations,[mode]:nextDisplay}};
            }else if(ops.targetOnly?.(mode)&&!Object.keys(edits).length){
                const record=ops.record(state,mode);
                if(record&&!record.complete&&!record.partial&&!(record.units||[]).length){
                    const revised={...record,plainKorean:nextDisplay};
                    if(ops.validate(revised,original)){
                        direct={...next,canonical:next.canonical,canonicals:{...next.canonicals}};
                        ops.remember(direct,revised);
                    }
                }
            }
            if(direct&&ops.display(ops.pick(direct,mode)?.text,mode)===nextDisplay)next=direct;
            else{
                // A mixed/partially aligned projection retains its verified native
                // record; store only the current changed range in that same variant.
                const patch=displayDifference(base,nextDisplay,ops.hash);
                if(patch)edits[mode]=patch;
                if(Object.keys(edits).length)next.manualDisplayEdits=edits;else delete next.manualDisplayEdits;
            }
            Object.assign(next,{original,originalHash:key,activeMode:mode,showing:true,updatedAt:Date.now(),
                revision:(Number(state.revision)||0)+1,version:(Number(state.version)||0)+1});
            cloned.variants??={};cloned.variants[key]=next;
            Object.assign(cloned,{activeKey:key,original,originalHash:key,activeMode:mode,showing:true,
                translations:{...next.translations},updatedAt:next.updatedAt,revision:next.revision});
            delete cloned.manualDisplayEdits;
            if(ops.display(ops.pick(next,mode)?.text,mode)!==nextDisplay)return null;
            const swipe=message.swipe_id,revision=state.revision;
            let committed=false;
            return Object.freeze({commit(){
                if(committed||ops.busy?.()||message.swipe_id!==swipe||message.extra?.phraseDesk!==root||
                    state.revision!==revision||ops.original(message)!==original||message.extra.display_text!==display)
                    throw new Error('Stale manual display edit');
                ops.apply(message,ops.compact(cloned),original);
                committed=true;
            }});
        },
        // A manually edited view is exact for its current mode; it is not a
        // fabricated sentence alignment. Keep the original variant for undo.
        prepareIndependent({message,source,nextSource,display,nextDisplay}) {
            if(ops.busy?.()||!ops.ownsDisplay?.(message?.extra)||
                ![source,nextSource,display,nextDisplay].every(v=>typeof v==='string'&&v.trim()))return null;
            const root=message.extra.phraseDesk,original=ops.original(message);
            const nextOriginal=ops.normalizeSource(nextSource),oldKey=ops.hash(original),key=ops.hash(nextOriginal);
            const state=root?.variants?.[oldKey]||root?.variants?.[root.activeKey]||root;
            const mode=state?.activeMode||root?.activeMode;
            if(!root||!mode||!nextOriginal||nextOriginal===original||ops.normalizeSource(source)!==original||
                state.original!==original||message.extra.display_text!==display||
                ops.display(ops.pick(state,mode)?.text,mode)!==display||
                ops.display(nextDisplay,mode)!==nextDisplay)return null;
            const cloned=ops.clone(root),existing=cloned.variants?.[key];
            const next=existing&&ops.display(ops.pick(existing,mode)?.text,mode)===nextDisplay
                ? {...existing} : {translations:{[mode]:nextDisplay},canonical:null,canonicals:{},source:state.source||''};
            Object.assign(next,{original:nextOriginal,originalHash:key,activeMode:mode,showing:true,
                updatedAt:Date.now(),revision:(Number(state.revision)||0)+1,version:(Number(state.version)||0)+1});
            if(ops.display(ops.pick(next,mode)?.text,mode)!==nextDisplay)return null;
            cloned.variants??={};cloned.variants[key]=next;
            Object.assign(cloned,{activeKey:key,original:nextOriginal,originalHash:key,translations:{...next.translations},
                canonical:next.canonical,canonicals:next.canonicals,activeMode:mode,showing:true,updatedAt:next.updatedAt,revision:next.revision});
            delete cloned.manualDisplayEdits;
            return preparedSourceEdit({ops,message,root,state,source,nextSource:nextOriginal,cloned,next,key,display});
        },
        prepare({message,source,nextSource,unitIndex,translation}) {
            if(ops.busy?.())return null;
            const root=message?.extra?.phraseDesk;
            const state=root?.variants?.[root.activeKey]||root;
            const mode=state?.activeMode||root?.activeMode;
            if(!root||!state||!mode||!Number.isSafeInteger(unitIndex)||
                typeof source!=='string'||typeof nextSource!=='string'||typeof translation!=='string'||!translation.trim())return null;
            if(ops.original(message)!==source||state.manualDisplayEdits?.[mode])return null;
            const record=ops.record(state,mode);
            if(!record?.complete||record.partial||record.source!==source||!ops.validate(record,source))return null;
            const oldUnit=record.units?.[unitIndex];
            if(!oldUnit||oldUnit.info)return null;
            const prefix=source.slice(0,oldUnit.start),suffix=source.slice(oldUnit.end);
            if(!nextSource.startsWith(prefix)||!nextSource.endsWith(suffix)||nextSource.length<prefix.length+suffix.length)return null;
            const newUnitText=nextSource.slice(prefix.length,nextSource.length-suffix.length);
            const plan=ops.plan(nextSource,record.infoFieldProtection||false,record.nestedEmphasisProtection===true);
            if(!plan?.supported||plan.items.length!==record.units.length)return null;
            const units=[];
            for(let i=0;i<plan.items.length;i++){
                const item=plan.items[i],old=record.units[i];
                if(i===unitIndex ? (item.sourceText!==newUnitText||item.start!==prefix.length||item.info) : item.sourceText!==old.sourceText)return null;
                units.push({id:item.id,start:item.start,end:item.end,sourceText:item.sourceText,
                    ko:i===unitIndex?translation:old.ko,sentenceId:item.sentenceId,lineId:item.lineId,
                    paragraphId:item.paragraphId,quoteId:item.quoteId,info:!!item.info});
            }
            const revised={...record,source:nextSource,sourceHash:ops.hash(nextSource),units,groups:plan.groups,
                infoRanges:plan.infoRanges,complete:true,partial:false,totalUnits:units.length,recoveredUnits:units.length,missingUnits:0,
                missingGroups:{sentence:[],line:[],paragraph:[],quote:[]},generatedAt:Date.now()};
            delete revised.pdSharedSource;delete revised.pdSharedFallback;delete revised.fallbackKorean;delete revised.fallbackAnchors;
            revised.plainKorean=ops.render(revised,0,nextSource.length).trim();
            if(!ops.validate(revised,nextSource))return null;
            const cloned=ops.clone(root),key=ops.hash(nextSource);
            const next=nextSource===source?{...cloned.variants?.[root.activeKey]||state,translations:{}}:{
                original:nextSource,originalHash:key,translations:{},canonical:null,canonicals:{},activeMode:mode,showing:true,source:state.source||''
            };
            next.original=nextSource;next.originalHash=key;next.activeMode=mode;next.showing=true;
            next.updatedAt=Date.now();next.revision=(state.revision||0)+1;next.version=(state.version||0)+1;
            ops.remember(next,revised);
            cloned.variants??={};cloned.variants[key]=next;
            Object.assign(cloned,{activeKey:key,original:nextSource,originalHash:key,translations:{},activeMode:mode,showing:true,updatedAt:next.updatedAt,revision:next.revision});
            if(!ops.pick(next,mode)?.text)return null;
            return preparedSourceEdit({ops,message,root,state,source,nextSource,cloned,next,key,display:message.extra?.display_text});
        }
    });
}

function preparedSourceEdit({ops,message,root,state,source,nextSource,cloned,next,key,display}){
    const swipe=message.swipe_id,revision=state.revision;
    let committed=false;
    const apply=(store)=>{
        if(message.extra.original_mes===source||message.extra.original_mes===message.extra.phraseDeskOriginal)message.extra.original_mes=nextSource;
        message.extra.phraseDeskOriginal=nextSource;
        ops.apply(message,ops.compact(store),nextSource);
        committed=true;
    };
    return Object.freeze({
        commit(){
            if(committed||ops.busy?.()||message.swipe_id!==swipe||message.extra?.phraseDesk!==root||
                state.revision!==revision||message.extra.display_text!==display||ops.original(message)!==nextSource)
                throw new Error('Stale manual translation edit');
            apply(cloned);
        },
        commitFork(newId){
            const oldId=swipe??0;
            if(committed||ops.busy?.()||state.revision!==revision||!Number.isSafeInteger(newId)||
                newId<=oldId||message.swipe_id!==newId||message.swipes?.[oldId]!==source||
                ops.original(message)!==nextSource||message.extra?.phraseDesk||message.extra?.display_text)
                throw new Error('Stale manual translation swipe');
            const fresh={activeKey:key,original:nextSource,originalHash:key,translations:{...next.translations},
                activeMode:next.activeMode,showing:true,updatedAt:next.updatedAt,revision:next.revision,variants:{[key]:next}};
            apply(fresh);
        }
    });
}
