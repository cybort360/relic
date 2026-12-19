"use client";
import React,{useEffect,useRef} from "react";
import {ArrowDown,ArrowRight} from "lucide-react";
import {flightCrop,openingFrame,scrollProgress,type Box} from "../lib/opening";
// Must match the media query that pins the stage in globals.css.
const PINNED="(prefers-reduced-motion: no-preference) and (min-height: 561px)";
/** The beetle watch's outline becomes a window that the visitor scrolls through into 1903. */
export function Opening({onBeetle,onFlight,onFind}:{onBeetle:()=>void;onFlight:()=>void;onFind:()=>void}){
const section=useRef<HTMLElement>(null),stage=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null),copy=useRef<HTMLDivElement>(null),plinth=useRef<HTMLButtonElement>(null),beetle=useRef<HTMLImageElement>(null),caption=useRef<HTMLSpanElement>(null),cue=useRef<HTMLDivElement>(null),ending=useRef<HTMLDivElement>(null);
useEffect(()=>{
const pinned=matchMedia(PINNED),flight=new Image(),context=canvas.current!.getContext("2d");
let shown=-1,raf=0,base:Box={x:0,y:0,width:0,height:0},size={width:0,height:0},ratio=1;
const fade=(el:HTMLElement|null,opacity:number)=>{if(!el)return;el.style.opacity=String(opacity);el.style.visibility=opacity<.01?"hidden":"visible"};
function measure(){
const s=stage.current!.getBoundingClientRect(),b=plinth.current!.getBoundingClientRect();
size={width:s.width,height:s.height};base={x:b.left-s.left,y:b.top-s.top,width:b.width,height:b.height};
ratio=Math.min(devicePixelRatio||1,2);canvas.current!.width=Math.round(size.width*ratio);canvas.current!.height=Math.round(size.height*ratio);
}
function draw(progress:number){
// A shared link leaves the gallery at once, possibly before the photograph has loaded.
if(!section.current)return;
const f=openingFrame(progress,base,size),rise=`translateY(${(f.copy-1)*28}px)`;
fade(copy.current,f.copy);fade(caption.current,f.copy);fade(cue.current,f.copy);fade(beetle.current,f.beetle);fade(ending.current,f.ending);
copy.current!.style.transform=rise;plinth.current!.style.pointerEvents=f.copy<.5?"none":"";
beetle.current!.style.transform=`translate(${f.box.x-base.x}px,${f.box.y-base.y}px) scale(${f.scale})`;
if(!context)return;
context.setTransform(ratio,0,0,ratio,0,0);context.globalCompositeOperation="source-over";context.clearRect(0,0,size.width,size.height);
if(!f.window||!flight.naturalWidth)return;
const crop=flightCrop(size,1.22-.22*f.settle);
context.globalAlpha=f.window;context.drawImage(flight,crop.x,crop.y,crop.width,crop.height,0,0,size.width,size.height);context.globalAlpha=1;
if(f.open||!beetle.current!.naturalWidth)return;
// Keep only the part of the photograph that falls inside the beetle.
context.globalCompositeOperation="destination-in";context.drawImage(beetle.current!,f.box.x,f.box.y,f.box.width,f.box.height);
}
const target=()=>{const r=section.current!.getBoundingClientRect();return scrollProgress(r.top,r.height,size.height)};
function tick(){if(!section.current)return;const goal=target(),gap=goal-shown;shown=Math.abs(gap)<.0005?goal:shown+gap*.2;draw(shown);raf=shown===goal?0:requestAnimationFrame(tick)}
const wake=()=>{if(pinned.matches&&!raf)raf=requestAnimationFrame(tick)};
function reset(){
if(!section.current)return;
cancelAnimationFrame(raf);raf=0;
if(pinned.matches){measure();shown=target();draw(shown);return}
for(const el of [copy,caption,cue,beetle,ending,plinth])el.current?.removeAttribute("style");
}
flight.onload=()=>{if(pinned.matches&&shown>=0)draw(shown)};flight.src="/artefacts/flight.jpg";
const resized=new ResizeObserver(reset);resized.observe(stage.current!);resized.observe(plinth.current!);
reset();addEventListener("scroll",wake,{passive:true});pinned.addEventListener("change",reset);
return()=>{cancelAnimationFrame(raf);resized.disconnect();flight.onload=null;removeEventListener("scroll",wake);pinned.removeEventListener("change",reset)};
},[]);
return <section className="opening" ref={section}><div className="opening-stage" ref={stage}>
<canvas ref={canvas} aria-hidden="true"/>
<div className="hero"><div className="hero-copy" ref={copy}><div className="eyebrow gold"><span className="small-dot"/> An interactive museum</div><h1>Everything worth<br/> <em>remembering.</em></h1><p>Step inside the stories ordinary objects and remarkable moments leave behind. Every exhibition is curated around your curiosity.</p><div className="hero-actions"><button className="primary" onClick={onBeetle}>Enter the museum <ArrowRight size={17}/></button><button className="secondary" onClick={onFind}>Find any object <ArrowDown size={15}/></button></div></div>
<div className="opening-object"><button className="opening-beetle" ref={plinth} onClick={onBeetle} aria-label="Open Time in disguise"><img ref={beetle} src="/artefacts/beetle-cutout.webp" width={674} height={697} alt="Gold and red enamel beetle-shaped watch with wings open"/></button><span className="opening-caption" ref={caption}>Time in disguise · Swiss, c. 1850–1860</span></div></div>
<div className="opening-cue" ref={cue} aria-hidden="true">Scroll to look inside <ArrowDown size={13}/></div>
<div className="opening-ending" ref={ending}><div><div className="eyebrow">17 December 1903</div><h2>This flight lasted twelve seconds.</h2><p>120 feet, near Kitty Hawk, North Carolina. One photograph caught it.</p><button className="primary" onClick={onFlight}>Open its exhibition <ArrowRight size={17}/></button></div></div>
</div></section>}
