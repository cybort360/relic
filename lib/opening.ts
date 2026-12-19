/** Geometry of beetle-cutout.webp, as fractions of its width and height: the deepest point inside
 *  the silhouette, and the radius (as a fraction of width) of the largest circle that fits there. */
export const BEETLE={focusX:.528,focusY:.696,radius:.243};
export type Box={x:number;y:number;width:number;height:number};
const clamp=(n:number)=>Math.min(1,Math.max(0,n));
/** Progress through one part of the scroll, eased so each part starts and stops gently. */
export const phase=(progress:number,from:number,to:number)=>{const t=clamp((progress-from)/(to-from));return t*t*(3-2*t)};
/** How far the sticky stage has been scrolled, from 0 to 1. */
export const scrollProgress=(top:number,height:number,viewport:number)=>height<=viewport?0:clamp(-top/(height-viewport));
/** Every value the opening draws with, derived from scroll alone so it runs the same both ways. */
export function openingFrame(progress:number,base:Box,stage:{width:number;height:number}){
const anchor={x:base.x+base.width*BEETLE.focusX,y:base.y+base.height*BEETLE.focusY};
// Big enough that a circle inside the silhouette covers the stage from its centre to its corners.
const full=Math.max(1,Math.hypot(stage.width,stage.height)/2/(BEETLE.radius*base.width)*1.06);
// Interpolating the exponent makes the zoom feel like a constant speed.
const scale=Math.pow(full,phase(progress,.06,.74)),move=phase(progress,.04,.5);
const focus={x:anchor.x+(stage.width/2-anchor.x)*move,y:anchor.y+(stage.height/2-anchor.y)*move};
return {scale,focus,
box:{x:focus.x-base.width*BEETLE.focusX*scale,y:focus.y-base.height*BEETLE.focusY*scale,width:base.width*scale,height:base.height*scale},
copy:1-phase(progress,0,.16),beetle:1-phase(progress,.12,.4),window:phase(progress,.08,.2),settle:phase(progress,.1,.9),ending:phase(progress,.72,.84),open:progress>=.74};
}
/** Source rectangle that fills the stage, kept clear of the glass plate's broken corner and edges. */
export function flightCrop(stage:{width:number;height:number},zoom=1){
const wide=stage.width>=stage.height,safe=wide?{x:80,y:30,width:900,height:505}:{x:205,y:30,width:770,height:675},ratio=stage.width/stage.height;
const height=Math.min(safe.height,safe.width/ratio)/zoom,width=height*ratio,within=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
return {x:within(580-width/2,safe.x,safe.x+safe.width-width),y:within(310-height/2,safe.y,safe.y+safe.height-height),width,height};
}
