import {z} from "zod/v4";
import {artifacts,isMuseumId,validatePersonalArtifact} from "../../../lib/artifacts";
import {getMuseumArtifact,MuseumUnavailable} from "../../../lib/museum";
import {CURATOR_RULES,demoProgram} from "../../../lib/curator";
import {callLimiter,gateway,isLive,model} from "../../../lib/gateway";
import {readFile} from "node:fs/promises";
import path from "node:path";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(){return Response.json({live:isLive()},{headers:{"Cache-Control":"no-store"}})}
const allowLiveCall=callLimiter();
const requestSchema=z.object({artifactId:z.string().max(100),lens:z.string().max(40),visitorIntent:z.string().max(400).default(""),personal:z.unknown().optional(),demo:z.boolean().default(false)});
export async function POST(req:Request){
let raw:unknown;try{if(Number(req.headers.get("content-length")||0)>4000000)return Response.json({error:"Request too large"},{status:413});const body=await req.text();if(body.length>4000000)return Response.json({error:"Request too large"},{status:413});raw=JSON.parse(body)}catch{return Response.json({error:"Invalid request."},{status:400})}
const parsed=requestSchema.safeParse(raw);if(!parsed.success)return Response.json({error:"Invalid curator input."},{status:400});const {artifactId,lens,visitorIntent,personal,demo}=parsed.data;
let museum=null;if(isMuseumId(artifactId))try{museum=await getMuseumArtifact(artifactId)}catch(e){if(!(e instanceof MuseumUnavailable))throw e;return Response.json({error:"The museum's collection isn't responding. Try again in a moment."},{status:502})}
const a=artifacts.find(a=>a.id===artifactId)||museum||validatePersonalArtifact(personal&&typeof personal==="object"?{...personal,image:"/artefacts/beetle.jpg"}:personal);if(!a||a.id!==artifactId)return Response.json({error:"Unknown artefact."},{status:404});
const live=isLive()&&!demo;
if(!live){const program=demoProgram(a,lens,visitorIntent);const lines=program.trimEnd().split("\n");const encoder=new TextEncoder();const stream=new ReadableStream({async start(controller){try{for(const line of lines){if(req.signal.aborted)break;controller.enqueue(encoder.encode(line+"\n"));await new Promise(r=>setTimeout(r,100))}controller.close()}catch{try{controller.close()}catch{}}}});return new Response(stream,{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store","X-Relic-Mode":"demo"}})}
if(!allowLiveCall())return Response.json({error:"Curator is busy. Try again in a minute or view the sample."},{status:429,headers:{"Retry-After":"60"}});
try{
const prompt=await readFile(path.join(process.cwd(),"lib","openui-prompt.txt"),"utf8");
// Image bytes and source URLs are not sent: the model selects trusted evidence IDs.
const {image,sources,...evidence}=a;const safeRecord={...evidence,sources:sources.map(({id,title,institution})=>({id,title,institution}))};
const completion=await gateway().chat.completions.create({model:model(),messages:[{role:"system",content:CURATOR_RULES+"\n"+prompt},{role:"user",content:JSON.stringify({artifact:safeRecord,lens,visitorIntent})}],stream:true},{signal:req.signal});
const encoder=new TextEncoder();
const body=new ReadableStream({async start(controller){let chars=0;try{for await(const chunk of completion){if(req.signal.aborted)break;const delta=chunk.choices[0]?.delta?.content;if(delta){chars+=delta.length;if(chars>30000)throw new Error("Output too large");controller.enqueue(encoder.encode(delta))}}controller.close()}catch(e){controller.error(e)}},cancel(){completion.controller.abort()}});
return new Response(body,{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store","X-Relic-Mode":"live"}});
}catch(e){console.error("Curator gateway request failed",e instanceof Error?e.name:"unknown");return Response.json({error:"Live curator unavailable. Check the gateway configuration or use the sample exhibition."},{status:502})}
}
