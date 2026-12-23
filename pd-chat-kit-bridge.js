/**
 * Optional, local-only integration for a validated manual original/translation edit.
 * No event handlers, no polling, no API calls, and no dependency on Chat Kit.
 * Planning and validation are delegated to Phrase Desk's own canonical implementation.
 */
export function createPhraseDeskEditBridge(ops) {
    return Object.freeze({
        prepare({message,source,nextSource,unitIndex,translation}) {
            if(ops.busy?.())return null;
            const root=message?.extra?.phraseDesk;
            const state=root?.variants?.[root.activeKey]||root;
            const mode=state?.activeMode||root?.activeMode;
            if(!root||!state||!mode||!Number.isSafeInteger(unitIndex)||
                typeof source!=='string'||typeof nextSource!=='string'||typeof translation!=='string'||!translation.trim())return null;
            if(ops.original(message)!==source)return null;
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
            const swipe=message.swipe_id;
            let committed=false;
            return Object.freeze({commit(){
                if(committed||ops.busy?.()||message.swipe_id!==swipe||message.extra?.phraseDesk!==root||ops.original(message)!==nextSource)
                    throw new Error('Stale manual translation edit');
                if(message.extra.original_mes===source||message.extra.original_mes===message.extra.phraseDeskOriginal)message.extra.original_mes=nextSource;
                message.extra.phraseDeskOriginal=nextSource;
                ops.apply(message,ops.compact(cloned),nextSource);
                committed=true;
            }});
        }
    });
}
