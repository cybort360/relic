import type {Artifact} from "./artifacts";
export type Question={question:string;factIds:string[]};
export type ReplayRun={distance:number;duration:number;speed:number};
// A label with a note illustrates one sentence, so it does not stand for the whole fact.
export const hotspotForFact=(a:Artifact,factId:string)=>a.hotspots.find(h=>h.factId===factId&&!h.note);
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
/** Offsets are percentages of the photo. Clamping keeps its edges outside the frame. */
export function cameraTransform(point:{x:number;y:number}|null,scale:number){
if(!point)return{x:0,y:0,scale:1};
const offset=(p:number)=>clamp(50-p*scale,100-100*scale,0);
return{x:offset(point.x),y:offset(point.y),scale};
}
/** Input is model output that may still be streaming, so every field can be missing. */
export function usableQuestions(a:Artifact,questions:unknown):Question[]{
if(!Array.isArray(questions))return[];
const seen=new Set<string>();
return questions.filter((q):q is Question=>{
if(typeof q?.question!=="string"||!q.question.endsWith("?")||q.question.length>120||seen.has(q.question))return false;
if(!Array.isArray(q.factIds)||!q.factIds.some((id:unknown)=>a.facts.some(f=>f.id===id)))return false;
seen.add(q.question);return true;
}).slice(0,3);
}
/** Position at the recorded average speed; the records do not describe acceleration. */
export function replayFrame({distance,duration,speed}:ReplayRun,elapsedMs:number){
const seconds=Math.min(duration,elapsedMs/1000*speed);
return{seconds,distance:distance*seconds/duration,done:seconds>=duration};
}
