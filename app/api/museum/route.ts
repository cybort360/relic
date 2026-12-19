import {isMuseumId} from "../../../lib/artifacts";
import {getMuseumArtifact,MuseumUnavailable,searchMuseum} from "../../../lib/museum";
export const runtime="nodejs";
export const dynamic="force-dynamic";
/** ?q= searches the open collection; ?id= returns one record for links and saved exhibitions. */
export async function GET(req:Request){
const params=new URL(req.url).searchParams,id=params.get("id"),query=(params.get("q")||"").trim();
try{
if(id!==null){const artifact=isMuseumId(id)?await getMuseumArtifact(id):null;return artifact?Response.json({artifact}):Response.json({error:"That museum record isn't available."},{status:404})}
if(query.length<2||query.length>80)return Response.json({error:"Search with 2 to 80 characters."},{status:400});
return Response.json(await searchMuseum(query));
}catch(e){if(!(e instanceof MuseumUnavailable))throw e;console.error("Museum request failed",e.message);return Response.json({error:"The museum's collection isn't responding. Try again in a moment."},{status:502})}
}
