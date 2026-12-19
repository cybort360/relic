import assert from "node:assert/strict";
import {test} from "node:test";
import {artifacts,lenses,validatePersonalArtifact} from "../lib/artifacts";
import {demoProgram} from "../lib/curator";
import {isRenderableExhibition,leadHotspot} from "../lib/exhibition";
import {cameraTransform,hotspotForFact,replayFrame,usableQuestions} from "../lib/stage";
const watch=artifacts[0],flight=artifacts[1];
const program=(...calls:string[])=>"root = Exhibit(["+calls.map((_,i)=>"c"+i).join(", ")+"])\n"+calls.map((c,i)=>"c"+i+" = "+c).join("\n")+"\n";
test("layouts that would render no evidence are rejected",()=>{
for(const calls of [[],['FactCard("nope")'],['FactGrid(["nope"])'],['Hotspots(["nope"])'],['Timeline([])'],["SourceDrawer()"],['FactCard("nope")',"SourceDrawer()"]])assert.equal(isRenderableExhibition(program(...calls),watch),false,JSON.stringify(calls));
// Known facts and IDs from the wrong list or artefact do not render either.
assert.equal(isRenderableExhibition(program('MaterialGrid(["size"])'),watch),false);
assert.equal(isRenderableExhibition(program('MaterialGrid(["gold"])'),flight),false);
});
test("malformed programmes are rejected",()=>{for(const p of ["","Sorry, I cannot help.",program('Table("x")')])assert.equal(isRenderableExhibition(p,watch),false)});
test("a layout with at least one known ID is accepted",()=>{for(const calls of [['FactCard("mechanism")'],['FactGrid(["nope","size"])'],['Hotspots(["wing"])'],['Timeline(["made"])'],['MaterialGrid(["gold"])'],['Measurements(["length"])'],['FactCard("nope")','FactCard("size")']])assert.equal(isRenderableExhibition(program(...calls),watch),true,JSON.stringify(calls))});
test("every sample exhibition is accepted",()=>{
const personal=validatePersonalArtifact({...watch,id:"personal-a",sources:[],hotspots:[],events:[],metrics:[],materials:[],facts:[{id:"memory",label:"Story",value:"Watch",description:"Mine",sourceIds:[],status:"reported"}]});assert(personal);
for(const a of [...artifacts,personal])for(const l of lenses)assert.equal(isRenderableExhibition(demoProgram(a,l),a),true,a.id+" "+l);
});
test("the photo opens on the first detail the layout talks about",()=>{
assert.equal(leadHotspot(program('FactCard("mechanism")','Measurements(["length"])','Hotspots(["dial","case"])'),watch),"dial");
assert.equal(leadHotspot(program('MaterialGrid(["enamel","gold"])'),watch),"wing");
assert.equal(leadHotspot(program('FactCard("camera")','FactCard("medium")'),flight),null);
assert.equal(leadHotspot("not a layout",watch),null);
});
test("the camera centres a detail without showing past the photo's edge",()=>{
const at=(x:number,y:number,scale:number)=>cameraTransform({x,y},scale);
assert.deepEqual(at(50,50,2),{x:-50,y:-50,scale:2});
assert.deepEqual(at(0,100,2),{x:0,y:-100,scale:2});
assert.deepEqual(cameraTransform(null,2),{x:0,y:0,scale:1});
for(const a of artifacts)for(const h of a.hotspots){const c=at(h.x,h.y,1.8);const x=h.x*1.8+c.x,y=h.y*1.8+c.y;assert(x>0&&x<100&&y>0&&y<100)}
});
test("facts map to the marker that shows them",()=>{assert.equal(hotspotForFact(watch,"gold")?.id,"case");assert.equal(hotspotForFact(watch,"jewels"),undefined)});
test("only questions this record can answer are offered",()=>{
const q=(question:string,factIds:string[])=>({question,factIds});
const good=q("How does it keep time?",["mechanism"]);
assert.deepEqual(usableQuestions(watch,[good,good,q("Who stole it?",["theft"]),q("No evidence?",[]),q("Not a question",["size"]),q("x".repeat(200)+"?",["size"])]),[good]);
assert.equal(usableQuestions(watch,["size","gold","enamel","date"].map(id=>q("What about "+id+"?",[id]))).length,3);
assert.deepEqual(usableQuestions(watch,undefined),[]);
assert.deepEqual(usableQuestions(watch,[{question:"Half stre"}] as any),[]);
});
test("questions alone are not an exhibition",()=>{assert.equal(isRenderableExhibition(program('NextQuestions([{question:"How does it work?",factIds:["mechanism"]}])'),watch),false)});
test("the replay uses the recorded distances and durations",()=>{
const runs=flight.replays!;assert.equal(runs.length,2);
for(const r of runs){const metric=(id:string)=>flight.metrics.find(m=>m.id===id);assert(metric(r.distanceId));assert.equal(metric(r.durationId)?.unit,"seconds")}
const first={distance:120,duration:12,speed:1};
assert.deepEqual(replayFrame(first,6000),{seconds:6,distance:60,done:false});
assert.deepEqual(replayFrame(first,12000),{seconds:12,distance:120,done:true});
assert.deepEqual(replayFrame({distance:852,duration:59,speed:8},99999),{seconds:59,distance:852,done:true});
assert.equal(isRenderableExhibition(program('Relive(["first-run"])'),flight),true);
assert.equal(isRenderableExhibition(program('Relive(["first-run"])'),watch),false);
});
test("sample questions lead to a different exhibition",()=>{for(const a of artifacts)for(const l of lenses){const p=demoProgram(a,l);const qs=[...p.matchAll(/question: "([^"]+)"/g)].map(m=>m[1]);assert(qs.length>=2,a.id+" "+l);for(const q of qs)assert.notEqual(demoProgram(a,l,q),p,q)}});
