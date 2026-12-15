export type Config = {target:number; required:number; selected:boolean[]; checkpoint:number; checkpointRequired:number; tickets:number};
export type Cost = {level:number; stones:number; refund:number; diamonds:number};
export function roll(levels:number[], random=Math.random) {
 const available=levels.map((v,i)=>v<30?i:-1).filter(i=>i>=0);
 if(!available.length)return -1;
 const i=available[Math.floor(random()*available.length)]; levels[i]++;return i;
}
export function hits(levels:number[],selected:boolean[]){return levels.reduce((s,v,i)=>s+(selected[i]?v:0),0)}
export function attempt(c:Config,cost:Cost[],random=Math.random){
 const levels=Array(6).fill(0);const history:number[]=[];
 for(let n=1;n<=c.target;n++){
  history.push(roll(levels,random));
  const h=hits(levels,c.selected);
  if(n===c.checkpoint && h<c.checkpointRequired || h+c.target-n<c.required)break;
 }
 const n=history.length;return {levels,history,success:n===c.target&&hits(levels,c.selected)>=c.required,reset:cost[n-1].diamonds,stones:cost[n-1].refund};
}
// Exact aggregate DP only while no individual cap can change selection probabilities.
export function theory(c:Config,cost:Cost[]){
 if(c.target>30)return null;
 const p=c.selected.filter(Boolean).length/6;let states=[1];let failureCost=0;let failureStones=0;
 for(let n=1;n<=c.target;n++){
  const next=Array(n+1).fill(0);states.forEach((v,h)=>{next[h]+=v*(1-p);next[h+1]+=v*p});
  next.forEach((v,h)=>{if((n===c.checkpoint&&h<c.checkpointRequired)||h+c.target-n<c.required){failureCost+=v*cost[n-1].diamonds;failureStones+=v*cost[n-1].refund;next[h]=0}});states=next;
 }
 const success=states.slice(c.required).reduce((a,b)=>a+b,0);return {success,diamonds:success?failureCost/success:Infinity,failedStones:success?failureStones/success:Infinity};
}
