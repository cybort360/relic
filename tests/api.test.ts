import assert from "node:assert/strict";
import {test} from "node:test";
import {createServer} from "node:http";
import {POST} from "../app/api/curate/route";
function request(body:unknown){return new Request("http://localhost/api/curate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)})}
test("curate API validates IDs and returns a labelled stream",async()=>{const bad=await POST(request({artifactId:"unknown",lens:"Overview",demo:true}));assert.equal(bad.status,404);const r=await POST(request({artifactId:"first-flight",lens:"Engineering",demo:true}));assert.equal(r.status,200);assert.equal(r.headers.get("X-Relic-Mode"),"demo");assert.match(await r.text(),/root = Exhibit/);});
test("live route streams a mock OpenAI-compatible gateway response, curated metadata only",async()=>{
const previous={key:process.env.THESYS_API_KEY,url:process.env.OPENUI_BASE_URL,model:process.env.OPENUI_MODEL};
let input:any;const server=createServer((req,res)=>{let body="";req.on("data",x=>body+=x);req.on("end",()=>{input=JSON.parse(body);res.writeHead(200,{"content-type":"text/event-stream"});const parts=["root = Exhibit([one])\n",'one = FactCard("mechanism")\n'];for(const content of parts){res.write("data: "+JSON.stringify({id:"mock",object:"chat.completion.chunk",created:1,model:"mock",choices:[{index:0,delta:{content},finish_reason:null}]})+"\n\n")};res.end("data: [DONE]\n\n")})});
await new Promise<void>((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",()=>resolve())});try{
const addr=server.address();assert(addr&&typeof addr==="object");
process.env.THESYS_API_KEY="test-key-not-real";process.env.OPENUI_BASE_URL="http://127.0.0.1:"+addr.port+"/v1";process.env.OPENUI_MODEL="mock";
const response=await POST(request({artifactId:"beetle-watch",lens:"Engineering",visitorIntent:"Show construction"}));assert.equal(response.status,200);assert.equal(response.headers.get("X-Relic-Mode"),"live");assert.match(await response.text(),/FactCard\("mechanism"\)/);assert.equal(input.stream,true);assert.match(input.messages[0].content,/Exhibit/);const data=JSON.parse(input.messages[1].content);assert.equal(data.artifact.image,undefined);assert.equal(data.artifact.sources[0].url,undefined);assert.equal(data.lens,"Engineering");
}finally{for(const [k,v] of Object.entries({THESYS_API_KEY:previous.key,OPENUI_BASE_URL:previous.url,OPENUI_MODEL:previous.model})){if(v===undefined)delete process.env[k];else process.env[k]=v}server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()))}
});
test("a refusal sent inside the stream becomes a clear message, not a broken response",async()=>{
const previous={THESYS_API_KEY:process.env.THESYS_API_KEY,OPENUI_BASE_URL:process.env.OPENUI_BASE_URL,OPENUI_MODEL:process.env.OPENUI_MODEL};
let reply="";const server=createServer((_,res)=>{res.writeHead(200,{"content-type":"text/event-stream"});res.end(reply)});
await new Promise<void>(r=>server.listen(0,"127.0.0.1",()=>r()));try{
const addr=server.address();assert(addr&&typeof addr==="object");
Object.assign(process.env,{THESYS_API_KEY:"test-key-not-real",OPENUI_BASE_URL:"http://127.0.0.1:"+addr.port+"/v1",OPENUI_MODEL:"mock"});
const ask=()=>POST(request({artifactId:"beetle-watch",lens:"Overview"}));
reply="data: "+JSON.stringify({error:{message:"You've used today's free-model requests.",type:"promotion_blocked",code:"429"}})+"\n\n";
const used=await ask();assert.equal(used.status,429);assert.match((await used.json()).error,/used up/);
reply="data: "+JSON.stringify({error:{message:"secret detail",code:"500"}})+"\n\n";
const broken=await ask();assert.equal(broken.status,502);assert.doesNotMatch(await broken.text(),/secret detail/);
reply="data: [DONE]\n\n";assert.equal((await ask()).status,502);
}finally{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v}server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()))}
});
