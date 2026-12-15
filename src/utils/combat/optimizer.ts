import {scoreCombat,type SupportData,type SupportScenario} from './combat-support';
import type {Entry} from './skill-effects';
export interface SearchOptions { starts?:number; rounds?:number; limit?:number; seed?:number; baseline?:Entry[]; }
export function optimize(pool:Entry[], scenario:SupportScenario,data:SupportData, options:SearchOptions={}) {
 const normals=pool.filter(e=>e.skill.category==='Normal'), fusions=pool.filter(e=>e.skill.category==='Fusion');
 const normalCount=options.baseline?.filter(e=>e.skill.category==='Normal').length??5, fusionCount=options.baseline?.filter(e=>e.skill.category==='Fusion').length??2;
 const slots=normalCount+fusionCount;
 if(normals.length<normalCount||fusions.length<fusionCount||new Set(pool.map(e=>e.skill.id)).size!==pool.length) throw Error('Invalid candidate pool');
 const starts=options.starts??8, rounds=options.rounds??5, limit=options.limit??10;
 if(!Number.isInteger(starts)||starts<1||starts>30||!Number.isInteger(rounds)||rounds<1||rounds>20||!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid search options');
 let seed=(options.seed??42)>>>0; const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const sample=(a:Entry[],n:number)=>{const b=[...a];for(let i=0;i<n;i++){const j=i+Math.floor(random()*(b.length-i));[b[i],b[j]]=[b[j],b[i]];}return b.slice(0,n);};
 const cache=new Map<string,number>(); const best:{entries:Entry[];score:number;key:string;alignedShare:number}[]=[];
 const evaluate=(entries:Entry[])=>{const key=entries.map(e=>e.skill.id).sort((a,b)=>a-b).join(',');const old=cache.get(key);if(old!==undefined)return old;const {score,alignedShare}=scoreCombat(entries,scenario,data);cache.set(key,score);best.push({entries:[...entries],score,key,alignedShare});return score;};
 const baseline=options.baseline?scoreCombat(options.baseline,scenario,data):undefined;
 for(let start=0;start<starts;start++){
 let current=start===0&&options.baseline?options.baseline.map(e=>pool.find(p=>p.skill.id===e.skill.id)??e):[...sample(normals,normalCount),...sample(fusions,fusionCount)];
 if(current.some(e=>!pool.includes(e)))throw Error('Baseline skill missing from pool');
 let score=evaluate(current);
 for(let round=0;round<rounds;round++){
 let next=current, nextScore=score;const ids=new Set(current.map(e=>e.skill.id));
 for(let i=0;i<slots;i++)for(const e of current[i].skill.category==='Normal'?normals:fusions){if(ids.has(e.skill.id))continue;const trial=[...current];trial[i]=e;const value=evaluate(trial);if(value>nextScore){next=trial;nextScore=value;}}
 // Random pair replacements permit crossing local optima without exhaustive pair enumeration.
 for(let k=0;k<200&&slots>1;k++){const i=Math.floor(random()*slots),j=Math.floor(random()*slots);if(i===j)continue;const trial=[...current];const a=sample(current[i].skill.category==='Normal'?normals:fusions,1)[0],b=sample(current[j].skill.category==='Normal'?normals:fusions,1)[0];trial[i]=a;trial[j]=b;if(new Set(trial.map(e=>e.skill.id)).size!==slots)continue;const value=evaluate(trial);if(value>nextScore){next=trial;nextScore=value;}}
 if(nextScore<=score)break;current=next;score=nextScore;
 }
 }
 const ranked=best.sort((a,b)=>b.score-a.score);
 const floor=(ranked[0]?.score??0)*(1-scenario.weaknessTolerance/100);
 const preferred=ranked.filter(b=>b.score>=floor).sort((a,b)=>b.alignedShare-a.alignedShare||b.score-a.score);
 const shortlist=[...new Map([...ranked.slice(0,limit),...preferred.slice(0,limit)].map(b=>[b.key,b])).values()];
 return {evaluated:cache.size,baseline,builds:shortlist.map(b=>({entries:b.entries,...scoreCombat(b.entries,scenario,data),relativeToBaseline:baseline&&baseline.score>0?b.score/baseline.score:undefined}))};
}
