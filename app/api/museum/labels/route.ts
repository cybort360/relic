import {isMuseumId} from "../../../../lib/artifacts";
import {callLimiter,isLive} from "../../../../lib/gateway";
import {findLabels,type Label} from "../../../../lib/labels";
import {getMuseumArtifact,keepLabels} from "../../../../lib/museum";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const allow=callLimiter(),pending=new Map<string,Promise<Label[]>>(),unlabelled=new Set<string>();
/** Labels are an extra: every failure answers with none, and the exhibition carries on without them. */
export async function GET(req:Request){
const none=(status:number)=>Response.json({hotspots:[]},{status,headers:{"Cache-Control":"no-store"}});
const id=new URL(req.url).searchParams.get("id");if(!isMuseumId(id??""))return none(404);
try{
const a=await getMuseumArtifact(id!);if(!a)return none(404);
let hotspots=a.hotspots;
if(!hotspots.length){
if(!isLive()||unlabelled.has(a.id))return none(200);
let work=pending.get(a.id);
if(!work){if(!allow())return none(429);work=findLabels(a).finally(()=>pending.delete(a.id));pending.set(a.id,work)}
hotspots=await work;keepLabels(a,hotspots);if(!hotspots.length&&unlabelled.size<1000)unlabelled.add(a.id);
}
// The browser keeps good labels for a day, which saves model calls and keeps them in place.
return hotspots.length?Response.json({hotspots},{headers:{"Cache-Control":"private, max-age=86400"}}):none(200);
}catch(e){console.error("Labelling failed",e instanceof Error?e.name:"unknown");return none(502)}
}
