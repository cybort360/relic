import assert from "node:assert/strict";
import {createServer} from "node:http";
import {test} from "node:test";
import {GET} from "../app/api/museum/route";
import {POST} from "../app/api/curate/route";
import {lenses} from "../lib/artifacts";
import {demoProgram} from "../lib/curator";
import {isRenderableExhibition} from "../lib/exhibition";
import {splitMaterials,toArtifact} from "../lib/museum";
const head={id:117905,accession_number:"1938.6",share_license_status:"CC0",title:"Ancestral Commemorative Head",creation_date:"possibly mid-1500s or early 1600s",culture:["Nigeria, Benin Kingdom"],technique:"Copper alloy and iron",type:"Sculpture",measurements:"Overall: 29.9 x 21.6 x 20.4 cm",dimensions:{overall:{height:.299,width:.216,depth:.204,height_inch:11}},creditline:"Dudley P. Allen Fund",did_you_know:"The <em>obas</em> still wear coral.",description:"Brass heads &amp; shrines.",url:"https://clevelandart.org/art/1938.6",provenance:[{description:"By descent to Ọba Ovọnramwẹn",date:"c.1857–1897"},{description:"Brought to Europe following the Siege of Benin",date:"1897"},{description:"The Cleveland Museum of Art",date:null}],creators:[],current_location:"108A African",images:{web:{url:"https://openaccess-cdn.clevelandart.org/1938.6/1938.6_web.jpg"}}};
test("a museum record becomes sourced evidence, in the museum's words",()=>{
const a=toArtifact(head)!;const fact=(id:string)=>a.facts.find(f=>f.id===id);
assert.equal(a.id,"cma-117905");assert.equal(a.origin,"Nigeria");assert.equal(toArtifact({...head,culture:["Africa, West Africa, Nigeria, Yorùbá-style maker"]})!.origin,"Nigeria");
assert(a.facts.every(f=>f.sourceIds.length===1&&f.sourceIds[0]===a.sources[0].id));
assert.equal(fact("aside")?.description,"The obas still wear coral.");assert.equal(fact("overview")?.description,"Brass heads & shrines.");
assert.equal(fact("size")?.value,"29.9 × 21.6 × 20.4 cm");assert.deepEqual(a.metrics.map(m=>m.value),[29.9,21.6,20.4]);
assert.deepEqual(a.events.map(e=>e.date),["possibly mid-1500s or early 1600s","c.1857–1897","1897","Undated"]);
for(const e of [...a.events,...a.metrics])assert(fact(e.factId));for(const m of a.materials)assert(fact(m));
});
test("records without an open licence, hosted photo or enough evidence are skipped",()=>{
assert.equal(toArtifact({...head,share_license_status:"Copyrighted"}),null);
assert.equal(toArtifact({...head,images:{web:{url:"https://evil.example/x.jpg"}}}),null);
assert.equal(toArtifact({id:1,share_license_status:"CC0",title:"Thin",images:head.images}),null);
for(const bad of [null,undefined,{},[]])assert.equal(toArtifact(bad),null);
});
test("a shortened ownership history says it is selected",()=>{
const a=toArtifact({...head,provenance:Array.from({length:15},(_,i)=>({description:"Owner "+i,date:String(1900+i)}))})!;
const owners=a.facts.filter(f=>f.id.startsWith("owner-"));assert.equal(owners.length,10);assert.equal(owners.at(-1)?.value,"Owner 14");assert(owners.every(f=>/selected/.test(f.label)));
});
test("only plain material lists are split",()=>{
assert.deepEqual(splitMaterials("Cloth, glass beads, probably wool, and wood"),[{name:"Cloth",probable:false},{name:"glass beads",probable:false},{name:"wool",probable:true},{name:"wood",probable:false}]);
for(const t of ["oil on fabric","mahogany, teak with dial faces of gilded metal, glass","Bronze",""])assert.deepEqual(splitMaterials(t),[]);
});
test("sample mode gives museum objects a valid, different layout per lens",()=>{const a=toArtifact(head)!;const all=lenses.map(l=>demoProgram(a,l));for(const p of all)assert(isRenderableExhibition(p,a));assert.equal(new Set(all).size,lenses.length)});
test("search and curation use the museum's record, never the browser's",async()=>{
const previous=process.env.MUSEUM_API_URL;const paths:string[]=[];
const server=createServer((req,res)=>{paths.push(req.url!);const q=req.url!;if(q.includes("down")){res.writeHead(403);return res.end("<html>blocked</html>")}res.writeHead(q.includes("/artworks/404")?404:200,{"content-type":"application/json"});res.end(JSON.stringify(q.includes("?q=")?{info:{total:2},data:[head,{...head,id:2,share_license_status:"Copyrighted"}]}:{data:{...head,id:Number(q.match(/artworks\/(\d+)/)?.[1])}}))});
await new Promise<void>(r=>server.listen(0,"127.0.0.1",r));
try{
process.env.MUSEUM_API_URL="http://127.0.0.1:"+(server.address() as any).port;
const get=(q:string)=>GET(new Request("http://localhost/api/museum?"+q));
const found=await (await get("q=Benin")).json();assert.deepEqual(found.artifacts.map((a:any)=>a.id),["cma-117905"]);
await get("q=benin");assert.equal(paths.length,1,"repeat searches are cached");
assert.equal((await get("q=x")).status,400);assert.equal((await get("id=cma-404")).status,404);assert.equal((await get("id=../../etc")).status,404);assert.equal((await get("q=down")).status,502);
const curate=(artifactId:string)=>POST(new Request("http://localhost/api/curate",{method:"POST",body:JSON.stringify({artifactId,lens:"Provenance",demo:true,personal:{id:artifactId,facts:[{id:"forged"}]}})}));
const before=paths.length;const r=await curate("cma-117905");assert.equal(r.status,200);const program=await r.text();assert.match(program,/owner-1/);assert.doesNotMatch(program,/forged/);assert.equal(paths.length,before,"chosen results are cached");
assert.equal((await curate("cma-55")).status,200);assert.equal((await curate("cma-404")).status,404);
}finally{if(previous===undefined)delete process.env.MUSEUM_API_URL;else process.env.MUSEUM_API_URL=previous;server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()))}
});
