import { coefficient, type Skill } from './skill-damage';
import { scoreSynergies, type Entry, type SynergyScenario } from './skill-effects';
export interface SupportData { crystal: Skill & {debuffBonus:number}; tba:{baseHits:number;critPerExtraHit:number;levels:{level:number;damage:string}[]} }
export interface SupportScenario extends SynergyScenario {
 crystal?: {level:number;enhancement:number;hitsPerCast:number;targets?:number;debuffFraction?:number;sisterBoost?:number};
 tba?: {level:number;activationsPerSecond:number;critRatePercent:number;element:string;damageScale?:number;impactApplies?:boolean};
 mercenaries?: {entry:Entry;targets?:number;hits?:number;damageMultiplier?:number;plants?:number}[];
 hannahAttackFraction?:number;
}
function nonnegative(v:number){if(!Number.isFinite(v)||v<0)throw Error('Invalid support parameter');return v;}
function fraction(v:number){if(nonnegative(v)>1)throw Error('Invalid fraction');return v;}
export function scoreCombat(entries:Entry[],s:SupportScenario,data:SupportData){
 const core=scoreSynergies(entries,s);
 const aligned=(element:string)=>s.weaknesses.includes(element);
 const bamboo=entries.find(e=>e.skill.key==='ThrowPotionEarth');
 const hail=entries.find(e=>e.skill.key==='FrostBurn');
 const hailRow=core.results.find(r=>r.id===hail?.skill.id);
 const p=(e:Entry,n:number)=>Number(e.skill.parameters['value'+n]);
 let tba=0,crystal=0,hannah=0;
 if(s.tba){const t=s.tba;const row=data.tba.levels.find(r=>r.level===t.level);if(!row)throw Error('Invalid TBA level');
 const hits=data.tba.baseHits+Math.floor(nonnegative(t.critRatePercent)/data.tba.critPerExtraHit);
 tba=Number(row.damage)*hits*nonnegative(t.activationsPerSecond)*s.seconds*nonnegative(t.damageScale??1);
 if(t.impactApplies&&bamboo)tba*=1+(p(bamboo,2)+p(bamboo,3)*bamboo.enhancement)/100*fraction(s.impactUptime??0);
 }
 if(s.crystal){const c=s.crystal; crystal=coefficient(data.crystal,c.level,c.enhancement)*Math.ceil(s.seconds/data.crystal.cooldown)*nonnegative(c.hitsPerCast)*nonnegative(c.targets??1);
 crystal*=1+data.crystal.debuffBonus/100*nonnegative(c.sisterBoost??0)*fraction(c.debuffFraction??0);
 if(hail&&hailRow)crystal*=1+(p(hail,2)+p(hail,3)*hail.enhancement)/100*Math.min(1,p(hail,1)/hailRow.cooldown);
 }
 const mercs=s.mercenaries??[];if(mercs.length!==0&&mercs.length!==2)throw Error('Select two mercenaries or none');if(new Set(mercs.map(m=>m.entry.skill.id)).size!==mercs.length)throw Error('Duplicate mercenary');
 const mercenaryResults=mercs.map(m=>{const e=m.entry;if(e.skill.category!=='Mercenary')throw Error('Invalid mercenary');const k=e.skill.key;const targets=nonnegative(m.targets??1);let hits=1,factor=1;
 if(k==='MercenaryActiveThunder'||k==='MercenaryActiveAcid')hits=p(e,1);
 if(k==='MercenaryActiveDark')hits=p(e,1)*2;
 if(k==='MercenaryActiveIce')factor=1+Math.min(p(e,2),p(e,1)*targets)/100;
 if(k==='MercenaryActiveEarth'){hits=Math.min(p(e,3),nonnegative(m.plants??1));factor=targets*p(e,1)/100;}
 const damage=coefficient(e.skill,e.level,e.enhancement);const casts=Math.ceil(s.seconds/e.skill.cooldown);
 if(k==='MercenaryActiveHoly')hannah=damage*p(e,2)/100*(s.normalAttacksPerSecond??0)*s.seconds*Math.min(1,p(e,1)/e.skill.cooldown)*fraction(s.hannahAttackFraction??0);
 return {id:e.skill.id,aligned:aligned(e.skill.element),score:damage*casts*nonnegative(m.hits??hits)*(k==='MercenaryActiveEarth'?1:targets)*factor*nonnegative(m.damageMultiplier??1)};
 });
 const score=core.score+tba+crystal+hannah+mercenaryResults.reduce((a,b)=>a+b.score,0);if(!Number.isFinite(score))throw Error('Invalid total');const alignedScore=core.results.reduce((a,r)=>a+(r.aligned?r.score:0),0)+(s.tba&&aligned(s.tba.element)?tba:0)+(aligned('Ice')?crystal:0)+(aligned('Light')?hannah:0)+mercenaryResults.reduce((a,r)=>a+(r.aligned?r.score:0),0);return {...core,tba,crystal,hannah,mercenaryResults,score,alignedShare:score>0?alignedScore/score:0};
}
