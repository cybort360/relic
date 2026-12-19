import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import type {Artifact} from "../lib/artifacts";
import {checkedLabels,sentenceFor,usableLabels} from "../lib/labels";
import {hotspotForFact} from "../lib/stage";
import {GET} from "../app/api/museum/labels/route";
const fact=(id:string,description:string)=>({id,label:id,value:id,description,sourceIds:["cma"],status:"documented" as const});
const a={id:"cma-1",hotspots:[],facts:[fact("overview","Cast c. 1550. The oba wears a netted cap. Layered necklaces cover his chin."),fact("owner-1","A necklace dealer, Paris")]} as unknown as Artifact;
const say=(items:unknown)=>"```json\n"+JSON.stringify(items)+"\n```";
test("each label carries the museum's own sentence about that part",()=>{
const [cap,neck]=usableLabels(a,say([{label:"netted cap",point:[200,500],factId:"overview"},{label:"layered necklaces",point:[700,500],factId:"overview"}]));
assert.deepEqual(cap,{id:"part-netted-cap",label:"Netted cap",x:50,y:20,factId:"overview",note:"The oba wears a netted cap."});assert.equal(neck.note,"Layered necklaces cover his chin.");
assert.equal(sentenceFor("bronze sword",a.facts[0].description),undefined);
assert.equal(hotspotForFact({...a,hotspots:[cap]},"overview"),undefined,"a part must not stand in for the whole record");
});
test("labels the record or photo can't support are dropped",()=>{
const ok={label:"netted cap",point:[200,500],factId:"overview"};
assert.equal(usableLabels(a,say([{...ok,label:"golden sword"},{...ok,factId:"made-up"},{label:"necklace",point:[1,1],factId:"owner-1"},{...ok,point:[2000,5]},{...ok,point:["1","2"]},{...ok,point:null},null,7])).length,0);
assert.equal(usableLabels(a,say([ok,{...ok,point:[900,900]},{...ok,label:"necklaces",point:[210,510]}])).length,1,"repeats and overlaps");
assert.deepEqual(usableLabels(a,say([{...ok,point:[0,1000]}])).map(l=>[l.x,l.y]),[[96,4]]);
for(const bad of ["","no","[","{}","[1"])assert.deepEqual(usableLabels(a,bad),[]);
});
test("without a live model the endpoint answers with no labels, and never for other ids",async()=>{
const old={key:process.env.THESYS_API_KEY,url:process.env.MUSEUM_API_URL};delete process.env.THESYS_API_KEY;
const server=createServer((_,res)=>{res.setHeader("content-type","application/json");res.end(JSON.stringify({data:{id:7,share_license_status:"CC0",title:"Cap",type:"Garment",technique:"Wool",creation_date:"1900s",culture:["Peru"],description:"A cap.",did_you_know:"Warm.",creditline:"Gift",current_location:"1",images:{web:{url:"https://openaccess-cdn.clevelandart.org/a.jpg"}}}}))});
await new Promise<void>(r=>server.listen(0,"127.0.0.1",r));
try{process.env.MUSEUM_API_URL="http://127.0.0.1:"+(server.address() as any).port;const get=(id:string)=>GET(new Request("http://localhost/api/museum/labels?id="+id));
const r=await get("cma-7");assert.equal(r.status,200);assert.deepEqual(await r.json(),{hotspots:[]});assert.equal(r.headers.get("cache-control"),"no-store");assert.equal((await get("personal-1")).status,404)}
finally{if(old.key!==undefined)process.env.THESYS_API_KEY=old.key;if(old.url===undefined)delete process.env.MUSEUM_API_URL;else process.env.MUSEUM_API_URL=old.url;server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()))}
});
test("labels checked in advance disappear if the museum's record stops supporting them",()=>{
const head={...a,id:"cma-117905"};assert.deepEqual(checkedLabels(head).map(l=>l.label),["Netted cap","Layered necklaces"]);assert.deepEqual(checkedLabels(a),[]);
});
test("every object labelled in advance has its photo in the project",async()=>{
const {existsSync}=await import("node:fs");const {knownLabels,localPhoto}=await import("../lib/known-labels");
for(const id of Object.keys(knownLabels))assert(existsSync("public"+localPhoto(id)),id);assert.equal(localPhoto("cma-1"),undefined);
});
