import test from "node:test";
import assert from "node:assert/strict";
import {BEETLE,flightCrop,openingFrame,scrollProgress} from "../lib/opening";
const stages=[{width:1440,height:900},{width:2560,height:1080},{width:390,height:844},{width:768,height:1024}];
const base={x:40,y:120,width:280,height:290};
test("the opening starts on the object and ends with the window covering the stage",()=>{for(const stage of stages){
const first=openingFrame(0,base,stage);assert.equal(first.scale,1);assert.ok(Math.abs(first.box.x-base.x)<1e-6&&Math.abs(first.box.y-base.y)<1e-6);assert.equal(first.copy,1);assert.equal(first.window,0);assert.equal(first.ending,0);
const open=openingFrame(.74,base,stage);assert.ok(open.open);assert.ok(Math.abs(open.focus.x-stage.width/2)<1e-6);
assert.ok(BEETLE.radius*open.box.width>=Math.hypot(stage.width,stage.height)/2,"no silhouette edge may be left when the mask is dropped");
assert.equal(openingFrame(1,base,stage).ending,1)}});
test("the opening only ever zooms in, and its copy leaves before the ending arrives",()=>{let last=0;for(let p=0;p<=1;p+=.02){const f=openingFrame(p,base,stages[0]);assert.ok(f.scale>=last);last=f.scale;assert.ok(!(f.copy>0&&f.ending>0))}});
test("scroll progress is clamped, and zero when the stage is not pinned",()=>{assert.equal(scrollProgress(50,2700,900),0);assert.equal(scrollProgress(-900,2700,900),.5);assert.equal(scrollProgress(-9000,2700,900),1);assert.equal(scrollProgress(-100,800,900),0)});
test("the flight photograph fills any stage without its damaged corner",()=>{for(const stage of stages)for(const zoom of [1,1.22]){const c=flightCrop(stage,zoom);assert.ok(Math.abs(c.width/c.height-stage.width/stage.height)<1e-6);assert.ok(c.x>=75&&c.y>=25&&c.x+c.width<=985&&c.y+c.height<=710);assert.ok(c.x>=200||c.y+c.height<=540)}});
