export interface Skill {
  id: number; name: string; key: string; category: string; element: string;
  cooldown: number; base: string; growth: string;
  enhancements: {level: number; multiplier: string; requiredLevel: number}[];
}
export function coefficient(skill: Skill, level: number, enhancement: number): number {
  if (!Number.isInteger(level) || level < 1 || !Number.isInteger(enhancement) || enhancement < 0) throw new Error('Invalid skill level or enhancement');
  const row = skill.enhancements.find(e => e.level === enhancement);
  if (enhancement && (!row || row.requiredLevel > level)) throw new Error('Enhancement unavailable at this level');
  return (Number(skill.base) + (level - 1) * Number(skill.growth)) * Number(row?.multiplier ?? 1);
}
export interface Scenario {
  seconds: number; weaknesses: string[]; weaknessTolerance: number;
  // User assumptions: applications per cast, average targets per application, effective cooldown.
  overrides?: Record<number, {hits?: number; targets?: number; cooldown?: number; multiplier?: number}>;
}
export function estimate(skill: Skill, level: number, enhancement: number, scenario: Scenario) {
  const o = scenario.overrides?.[skill.id];
  const cooldown = o?.cooldown ?? skill.cooldown;
  if (!(cooldown > 0) || !(scenario.seconds > 0)) throw new Error('Invalid duration or cooldown');
  const damage = coefficient(skill, level, enhancement);
  const hits = o?.hits ?? 1, targets = o?.targets ?? 1;
  const casts = Math.ceil(scenario.seconds / cooldown);
  return {damage, casts, score: damage * casts * hits * targets * (o?.multiplier ?? 1)};
}
export function compareLoadout(entries: {skill: Skill; level: number; enhancement: number}[], scenario: Scenario) {
 if(entries.filter(e=>e.skill.category==='Normal').length>5 || entries.filter(e=>e.skill.category==='Fusion').length>2 || entries.some(e=>!['Normal','Fusion'].includes(e.skill.category)) || new Set(entries.map(e=>e.skill.id)).size!==entries.length) throw Error('Select up to five distinct normal and two distinct fusion skills');
  const results = entries.map(e=>({name:e.skill.name,...estimate(e.skill,e.level,e.enhancement,scenario)}));
  return {results, score: results.reduce((sum,r)=>sum+r.score,0)};
}
