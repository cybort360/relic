import {createParser} from "@openuidev/react-lang";
import {relicLibrary} from "../components/openui";
import type {Artifact} from "./artifacts";
import {hotspotForFact} from "./stage";
type Node={typeName?:string;props?:Record<string,unknown>};
// Maps each component's evidence IDs to the facts they show. Mirrors the lookups in
// components/openui.tsx, where unknown IDs render nothing. SourceDrawer and NextQuestions are
// absent on purpose: on their own they are not an exhibition.
const facts=(a:Artifact)=>a.facts.map(f=>[f.id,f.id] as const);
const evidence:Record<string,(a:Artifact)=>(readonly [string,string])[]>={
FactCard:facts,
FactGrid:facts,
MaterialGrid:a=>facts(a).filter(([id])=>a.materials.includes(id)),
Hotspots:a=>a.hotspots.map(h=>[h.id,h.factId] as const),
Timeline:a=>a.events.map(e=>[e.id,e.factId] as const),
Measurements:a=>a.metrics.map(m=>[m.id,m.factId] as const),
Relive:a=>(a.replays??[]).map(r=>[r.id,r.factId] as const)
};
function shownFacts(node:Node,artifact:Artifact){
const known=new Map(evidence[node?.typeName??""]?.(artifact));
const requested=Array.isArray(node?.props?.ids)?node.props.ids:[node?.props?.id];
return requested.map(id=>known.get(id as string)).filter((id):id is string=>!!id);
}
/** Fact IDs a complete programme shows, in order, or null when it does not parse cleanly. */
function exhibitedFacts(program:string,artifact:Artifact){
const {root,meta}=createParser(relicLibrary.toJSONSchema(),"Exhibit").parse(program);
if(!root||meta.errors.length||meta.incomplete)return null;
const children=root.props.children;
return Array.isArray(children)?children.flatMap(c=>shownFacts(c as Node,artifact)):[];
}
/** True when the programme shows at least one piece of this artefact's evidence. */
export const isRenderableExhibition=(program:string,artifact:Artifact)=>!!exhibitedFacts(program,artifact)?.length;
/** The marker for the first exhibited fact that is visible in the photo. */
export function leadHotspot(program:string,artifact:Artifact){
for(const id of exhibitedFacts(program,artifact)??[]){const h=hotspotForFact(artifact,id);if(h)return h.id}
return null;
}
