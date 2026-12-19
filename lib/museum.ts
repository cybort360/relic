import {artifactSchema,type Artifact,type Fact} from "./artifacts";
import {checkedLabels} from "./labels";
import {localPhoto} from "./known-labels";
// Cleveland Museum of Art Open Access: no key, one request per search, CC0 records and photos.
// Records are fetched and mapped on the server only, so evidence never depends on the browser.
const API=()=>process.env.MUSEUM_API_URL||"https://openaccess-api.clevelandart.org/api";
const CDN="https://openaccess-cdn.clevelandart.org/";
const FIELDS="id,accession_number,share_license_status,title,creation_date,culture,technique,type,measurements,dimensions,creditline,did_you_know,description,wall_description,find_spot,url,provenance,inscriptions,creators,current_location,images";
const MUSEUM="The Cleveland Museum of Art";
export class MuseumUnavailable extends Error{}
const ENTITIES:Record<string,string>={amp:"&",lt:"<",gt:">",quot:'"',nbsp:" ","#39":"'"};
const text=(v:unknown)=>typeof v==="string"?v.replace(/<[^>]*>/g," ").replace(/&(\w+|#39);/g,(m,e)=>ENTITIES[e]??m).replace(/\s+/g," ").replace(/ ([,.;:)])/g,"$1").trim():"";
const clip=(s:string,max:number)=>s.length<=max?s:s.slice(0,max-1).replace(/\s+\S*$/,"")+"…";
const list=(v:unknown):any[]=>Array.isArray(v)?v:[];
const capital=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
/** Splits only plain lists such as "Cloth, glass beads, and wood"; anything more complex stays whole. */
export function splitMaterials(technique:string){
const items=technique.split(/,|\band\b/).map(s=>s.trim()).filter(Boolean);
if(items.length<2||items.length>8||/\b(with|on|of|over|under|in|from)\b|[\d;:()]/i.test(technique)||items.some(i=>i.length>30))return[];
return items.map(i=>{const name=i.replace(/^(probably|possibly)\s+/i,"");return{name,probable:name!==i}});
}
/** "Africa, West Africa, Nigeria, Yoruba maker" reads better as "Nigeria" than as a continent. */
const placeName=(culture:string)=>{const parts=culture.split(",").map(s=>s.trim());return parts.find(p=>!/^((north|south|east|west|central|southeast)(ern)? )?(africa|asia|europe)$/i.test(p))||parts[0]};
/** Returns null unless the record is CC0, has a hosted photo and has enough evidence to exhibit. */
export function toArtifact(record:any):Artifact|null{
const image=record?.images?.web?.url;
if(record?.share_license_status!=="CC0"||typeof image!=="string"||!image.startsWith(CDN)||!Number.isInteger(record.id))return null;
const facts:Fact[]=[],events:Artifact["events"]=[],materials:string[]=[],metrics:Artifact["metrics"]=[];
const add=(id:string,label:string,value:string,description:string,status:Fact["status"]="documented")=>{if(value&&description)facts.push({id,label,value:clip(value,120),description:clip(description,2500),sourceIds:["cma"],status})};
const type=text(record.type)||"Object",title=text(record.title),date=text(record.creation_date),culture=list(record.culture).map(text).filter(Boolean).join("; "),technique=text(record.technique),credit=text(record.creditline),accession=text(record.accession_number);
add("overview","About this work",type,text(record.description)||text(record.wall_description));
add("aside","Did you know?","From the museum's curators",text(record.did_you_know));
const makers=list(record.creators).map(c=>[text(c.description),text(c.role)] as const).filter(([name])=>name);
if(makers[0])add("maker",makers[0][1]?capital(makers[0][1]):"Maker",makers[0][0],"The museum credits "+makers.map(([name,role])=>name+(role?" as "+role:"")).join("; ")+".");
if(date){add("date","Date",date,"The museum dates this work "+date+".");events.push({id:"made",date:clip(date,40),factId:"date"})}
add("culture","Culture and place",culture,culture&&"The museum catalogues its culture as "+culture+".");
add("medium","Materials and technique",capital(technique),technique&&"The museum's full description of the materials and technique: "+technique+".");
for(const {name,probable} of splitMaterials(technique)){const id="material-"+name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,"-");if(materials.includes(id))continue;materials.push(id);add(id,"Material",capital(name),`The museum lists ${name.toLowerCase()} as a ${probable?"probable ":""}material.`,probable?"uncertain":"documented")}
const dimensions=record.dimensions&&typeof record.dimensions==="object"?record.dimensions:{};
const part=["overall","unframed","image"].find(k=>dimensions[k])??Object.keys(dimensions)[0];
const sizes=["height","width","depth","length","diameter"].flatMap(k=>{const metres=dimensions[part as string]?.[k];return typeof metres==="number"&&metres>0?[{k,cm:Math.round(metres*1000)/10}]:[]});
if(sizes.length){
const partNote=part==="overall"?"":` (${part})`;
add("size","Dimensions",sizes.map(s=>s.cm).join(" × ")+" cm",text(record.measurements)||sizes.map(s=>`${capital(s.k)} ${s.cm} cm`).join(", "));
for(const s of sizes)metrics.push({id:s.k,label:capital(s.k)+partNote,value:s.cm,unit:"cm",factId:"size"});
}
for(const [i,x] of list(record.inscriptions).slice(0,1).entries())add("inscription-"+i,"Inscription","Marked by hand or maker",[text(x.inscription),text(x.inscription_translation)&&"Translation: "+text(x.inscription_translation)].filter(Boolean).join(" "));
add("findspot","Where it was found",text(record.find_spot),text(record.find_spot)&&"The museum records the find spot as "+text(record.find_spot)+".");
const owners=list(record.provenance).map(p=>({date:text(p.date),who:text(p.description)})).filter(p=>p.who);
// Long histories keep both ends; the label says so, because an unexplained gap would mislead.
const kept=owners.length>10?[...owners.slice(0,6),...owners.slice(-4)]:owners;
kept.forEach((p,i)=>{const id="owner-"+(i+1);add(id,kept.length<owners.length?"Ownership record (selected)":"Ownership record",p.who,`${p.date||"Undated"}: ${p.who}`);events.push({id,date:clip(p.date||"Undated",40),factId:id})});
add("credit","How it joined the collection",credit,credit&&`Credit line: ${credit}.${accession?" Accession number "+accession+".":""}`);
const gallery=text(record.current_location);
add("gallery","Where to see it",gallery&&"Gallery "+gallery,gallery&&`The museum's record places it in gallery ${gallery}. Check with the museum before visiting.`);
if(facts.length<6)return null;
const url=text(record.url);
const parsed=artifactSchema.safeParse({id:"cma-"+record.id,type:"Object",title:clip(title||"Untitled",120),subtitle:clip([type,makers[0]?.[0]||culture].filter(Boolean).join(" · "),120),date:clip(date||"Date not recorded",80),origin:clip(placeName(text(list(record.culture)[0]))||"Origin not recorded",100),image:localPhoto("cma-"+record.id)??image,collection:MUSEUM,rights:"Public domain (CC0) · Cleveland Museum of Art Open Access",facts,sources:[{id:"cma",title:clip(title||"Untitled",120)+(accession?" • "+accession:""),institution:MUSEUM,url:url.startsWith("https://clevelandart.org/")||url.startsWith("https://www.clevelandart.org/")?url:"https://www.clevelandart.org/art/collection/search"}],hotspots:[],events,materials,metrics});
return parsed.success?{...parsed.data,hotspots:checkedLabels(parsed.data)}:null;
}
// Small in-memory caches: choosing a search result should not fetch its record again.
const records=new Map<string,Artifact>(),searches=new Map<string,{artifacts:Artifact[];total:number}>();
function remember<T>(cache:Map<string,T>,key:string,value:T,max:number){cache.delete(key);cache.set(key,value);if(cache.size>max)cache.delete(cache.keys().next().value!);return value}
let window={minute:0,count:0};
async function get(path:string){
const minute=Math.floor(Date.now()/60000);if(window.minute!==minute)window={minute,count:0};
if(++window.count>60)throw new MuseumUnavailable("Too many museum requests");
let response:Response;
try{response=await fetch(API()+path,{headers:{"User-Agent":"relic-museum/1.0",Accept:"application/json"},signal:AbortSignal.timeout(12000)})}catch{throw new MuseumUnavailable("Museum did not respond")}
if(response.status===404)return null;
if(!response.ok)throw new MuseumUnavailable("Museum returned "+response.status);
try{return await response.json()}catch{throw new MuseumUnavailable("Museum returned an unreadable record")}
}
export async function searchMuseum(query:string){
const key=query.trim().toLowerCase();const cached=searches.get(key);if(cached)return cached;
const body=await get(`/artworks/?q=${encodeURIComponent(key)}&cc0=1&has_image=1&limit=18&fields=${FIELDS}`);
const found=list(body?.data).map(toArtifact).filter((a):a is Artifact=>!!a).slice(0,12);
for(const a of found)if(!records.has(a.id))remember(records,a.id,a,400);
return remember(searches,key,{artifacts:found,total:Number(body?.info?.total)||found.length},100);
}
/** Later exhibitions of this record can then use the labels too. */
export const keepLabels=(a:Artifact,hotspots:Artifact["hotspots"])=>{if(hotspots.length)remember(records,a.id,{...a,hotspots},400)};
export async function getMuseumArtifact(id:string){
const cached=records.get(id);if(cached)return cached;
const body=await get(`/artworks/${id.slice(4)}?fields=${FIELDS}`);
const artifact=toArtifact(body?.data);
return artifact?.id===id?remember(records,id,artifact,400):null;
}
