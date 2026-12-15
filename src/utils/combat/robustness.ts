import { optimize, type SearchOptions } from './optimizer';
import { scoreCombat, type SupportData, type SupportScenario } from './combat-support';
import type { Entry } from './skill-effects';
type Merc = NonNullable<SupportScenario['mercenaries']>[number];
export interface NamedScenario {name:string; scenario:SupportScenario}
export function robustOptimize(pool:Entry[], mercs:Merc[], scenarios:NamedScenario[], data:SupportData, options:SearchOptions & {shortlist?:number}={}) {
 if(!scenarios.length || new Set(scenarios.map(s=>s.name)).size!==scenarios.length) throw Error('Provide distinct scenarios');
 if(mercs.length<2 || new Set(mercs.map(m=>m.entry.skill.id)).size!==mercs.length) throw Error('Invalid mercenary pool');
 const pairs:Merc[][]=[]; for(let i=0;i<mercs.length;i++)for(let j=i+1;j<mercs.length;j++)pairs.push([mercs[i],mercs[j]]);
 const candidates=new Map<string,Entry[]>(); const key=(e:Entry[])=>e.map(x=>x.skill.id).sort((a,b)=>a-b).join(',');
 let searched=0;
 for(const {scenario} of scenarios){const r=optimize(pool,{...scenario,mercenaries:[]},data,{...options,limit:options.shortlist??20});searched+=r.evaluated;for(const b of r.builds)candidates.set(key(b.entries),b.entries);}
 if(options.baseline)candidates.set(key(options.baseline),options.baseline);
 const rows=[...candidates.values()].flatMap(entries=>pairs.map(mercenaries=>({entries,mercenaries,details:scenarios.map(({scenario})=>scoreCombat(entries,{...scenario,mercenaries},data))})));
 const maxima=scenarios.map((_,i)=>rows.reduce((m,r)=>Math.max(m,r.details[i].score),0));
 const builds=rows.map(r=>{const ratios=r.details.map((v,i)=>maxima[i]>0?v.score/maxima[i]:1);return {...r,scores:r.details.map(d=>d.score),alignedShare:r.details[0].alignedShare,ratios,worst:Math.min(...ratios),mean:ratios.reduce((a,b)=>a+b,0)/ratios.length};}).sort((a,b)=>b.worst-a.worst||b.mean-a.mean);
 const floor=(builds[0]?.worst??0)*(1-scenarios[0].scenario.weaknessTolerance/100);
 const eligible=builds.filter(b=>b.worst>=floor).sort((a,b)=>b.alignedShare-a.alignedShare||b.worst-a.worst||b.mean-a.mean);
 const ranked=[...eligible,...builds.filter(b=>b.worst<floor)];
 return {searched,shortlisted:candidates.size,pairs:pairs.length,evaluated:rows.length,scenarioNames:scenarios.map(s=>s.name),maxima,builds:ranked.slice(0,options.limit??10)};
}
