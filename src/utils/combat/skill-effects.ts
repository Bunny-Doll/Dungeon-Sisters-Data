import { coefficient, type Skill, type Scenario } from './skill-damage';
export type Entry = {skill: Skill & {parameters: Record<string,string>}; level:number; enhancement:number};
export interface SynergyScenario extends Scenario {
  normalAttacksPerSecond?: number; acidApplicationsPerSecond?: number;
  comboChancePercent?: number; earthAllies?: number;
  freezeHitFraction?: number; conductionExtraTargets?: number;
  impactUptime?: number; normalAttackScore?: number;
  dualElementMode?: 'primary'|'either';
}
const dual: Record<string,string[]> = {FusionHolyPhysics:['Light','Physics'],FusionHolyThunder:['Light','Thunder'],FusionDarkEarth:['Dark','Earth'],FusionDarkPhysics:['Dark','Physics'],FusionIceThunder:['Ice','Thunder'],FusionIceAcid:['Ice','Acid'],FusionAcidDark:['Acid','Dark'],FusionAcidEarth:['Acid','Earth'],FusionEarthIce:['Earth','Ice'],FusionThunderAcid:['Thunder','Acid']};
const p=(e:Entry,n:number)=>Number(e.skill.parameters['value'+n]);
export function scoreSynergies(entries:Entry[], s:SynergyScenario){
 if(entries.filter(e=>e.skill.category==='Normal').length>5 || entries.filter(e=>e.skill.category==='Fusion').length>2 || entries.some(e=>!['Normal','Fusion'].includes(e.skill.category)) || new Set(entries.map(e=>e.skill.id)).size!==entries.length) throw Error('Select up to five distinct normal and two distinct fusion skills');
 if(!Number.isFinite(s.seconds)||s.seconds<=0||!Number.isFinite(s.weaknessTolerance)||s.weaknessTolerance<0||s.weaknessTolerance>50) throw Error('Invalid scenario');
 for(const v of [s.freezeHitFraction,s.impactUptime]) if(v!==undefined&&(!Number.isFinite(v)||v<0||v>1)) throw Error('Invalid fraction');
 for(const v of [s.normalAttacksPerSecond,s.acidApplicationsPerSecond,s.comboChancePercent,s.earthAllies,s.conductionExtraTargets,s.normalAttackScore]) if(v!==undefined&&(!Number.isFinite(v)||v<0)) throw Error('Invalid assumption');
 const find=(k:string)=>entries.find(e=>e.skill.key===k);
 const hail=find('FrostBurn'), freeze=find('ThrowPotionBlue'), bamboo=find('ThrowPotionEarth');
 const elements=(e:Entry)=>s.dualElementMode==='either'?(dual[e.skill.key]??[e.skill.element]):[e.skill.element];
 const rows=entries.map(e=>{
  const k=e.skill.key,o=s.overrides?.[e.skill.id];
  const potion=entries.find(x=>x.skill.key.startsWith('ThrowPotion')&&x.skill.element===e.skill.element);
  let cd=o?.cooldown??e.skill.cooldown*(potion?1-p(potion,1)/100:1);
  if(k==='FusionAcidDark'&&o?.cooldown===undefined) cd/=1+(s.normalAttacksPerSecond??0)*p(e,1);
  if(!Number.isFinite(cd)||cd<=0) throw Error('Invalid cooldown');
  const casts=Math.ceil(s.seconds/cd);
  if(casts>100000) throw Error('Too many casts');
  return {e,k,o,cd,casts};
 });
 const earthCasts=rows.filter(r=>r.e.skill.element==='Earth'&&r.e.skill.category==='Normal').reduce((n,r)=>n+r.casts,0);
 const earthCount=entries.filter(e=>e.skill.element==='Earth'&&e.skill.category==='Normal').length+(s.earthAllies??0);
 const hailRow=rows.find(r=>r.k==='FrostBurn');
 const hailUptime=hailRow?Math.min(1,p(hailRow.e,1)/hailRow.cd):0;
 const results=rows.map(({e,k,o,cd,casts})=>{
  let hits=1, duration=0, interval=0, factor=1;
  const notes:string[]=[];
  if(k==='FrostBurn'){duration=p(e,1);interval=.5;}
  if(k==='FusionIceThunder'||k==='FusionDarkEarth'){duration=p(e,1);interval=.5;}
  if(k==='FusionHolyPhysics')hits=4;
  if(k==='FusionDarkPhysics'||k==='FusionAcidEarth')hits=p(e,1);
  if(k==='FusionAcidEarth')factor*=1+p(e,2)*earthCount/100;
  if(k==='FusionAcidDark')factor*=1+p(e,2)*(casts-1)/200;
  if(k==='FusionEarthIce')factor*=1+p(e,1)*earthCasts/200;
  if(k==='FusionThunderAcid')factor*=1+p(e,2)*(s.acidApplicationsPerSecond??0)*s.seconds/200;
  if(k==='FusionIceAcid')factor*=1+Math.floor((s.comboChancePercent??0)/p(e,1))*p(e,2)/100;
  if(duration)hits=duration/interval;
  if(o?.hits!==undefined)hits=o.hits;
  else if(['ThunderField','SpawnIceDia','FusionAcidDark','FusionEarthIce','FusionThunderAcid'].includes(k))notes.push('Unknown total hits: using one application per cast; supply override.');
  if(hail&&elements(e).includes('Ice'))factor*=1+(p(hail,2)+p(hail,3)*hail.enhancement)/100*hailUptime;
  if(freeze)factor*=1+(p(freeze,2)+p(freeze,3)*freeze.enhancement)/100*(s.freezeHitFraction??0);
  if(find('ThrowPotionHoly'))factor*=1+(s.conductionExtraTargets??0);
  const aligned=elements(e).some(x=>s.weaknesses.includes(x));
  const score=coefficient(e.skill,e.level,e.enhancement)*casts*hits*(o?.targets??1)*factor*(o?.multiplier??1);
  if(!Number.isFinite(score)||score<0)throw Error('Invalid score');
  return {id:e.skill.id,name:e.skill.name,casts,cooldown:cd,hits,factor,score,aligned,notes};
 });
 const normalScore=(s.normalAttackScore??0)*(1+(bamboo?(p(bamboo,2)+p(bamboo,3)*bamboo.enhancement)/100*(s.impactUptime??0):0));
 return {results,normalScore,score:results.reduce((n,r)=>n+r.score,normalScore)};
}
