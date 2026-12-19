import {test,expect} from "@playwright/test";
test("gallery, streamed exhibit, lens, evidence and saved museum",async({page})=>{
await page.goto("/");
await expect(page.getByRole("heading",{name:"Everything worth remembering."})).toBeVisible();
await page.getByRole("button",{name:"Enter the museum"}).click();
await expect(page.getByRole("heading",{name:"Time in disguise"})).toBeVisible();
await expect(page.getByText("Material study",{exact:true})).toBeVisible();
await page.getByRole("button",{name:"Engineering",exact:true}).click();
await expect(page.getByText("In comparison",{exact:true})).toBeVisible();
await page.getByRole("button",{name:"Enamel wing",exact:true}).click();
await expect(page.getByText("Enamel wing",{exact:true})).toBeVisible();
await page.getByRole("button",{name:"Sources",exact:true}).click();
await expect(page.getByRole("dialog",{name:"Original sources"})).toBeVisible();
await page.getByRole("button",{name:"Close sources"}).click();
await page.getByRole("button",{name:"Save",exact:true}).click();
await page.getByRole("button",{name:/My museum/}).click();
await expect(page.getByText("Engineering · Sample")).toBeVisible();
await page.reload();
await page.getByRole("button",{name:/My museum/}).click();
await expect(page.getByText("Engineering · Sample")).toBeVisible();
});
test("first flight and source program on mobile",async({page})=>{
await page.setViewportSize({width:390,height:844});
await page.goto("/?artifact=first-flight");
await expect(page.getByRole("heading",{name:"Twelve seconds"})).toBeVisible();
await expect(page.getByText("In comparison",{exact:true})).toBeVisible();
await page.getByRole("button",{name:"Starting rail",exact:true}).first().click();
await expect(page.getByText("Read source",{exact:true})).toBeVisible();
await page.getByRole("button",{name:"Generated UI"}).click();
await expect(page.getByRole("dialog",{name:"OpenUI program"})).toContainText("root = Exhibit");
await page.getByRole("button",{name:"Close code"}).click();
expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
test("personal uploads, local persistence, and evidence status",async({page})=>{
await page.goto("/");
await page.getByRole("button",{name:"Add artefact",exact:true}).click();
await page.locator('input[type=file]').setInputFiles("public/artefacts/beetle.jpg");
await page.getByLabel("Title",{exact:true}).fill("Family keepsake");
await page.getByLabel("What do you know about it?").fill("A keepsake preserved by my family.");
await page.getByRole("button",{name:"Curate my artefact"}).click();
await expect(page.getByRole("heading",{name:"Family keepsake",exact:true}).first()).toBeVisible();
await expect(page.getByText("Owner-reported",{exact:true}).first()).toBeVisible();
await page.getByRole("button",{name:/My museum/}).click();
await expect(page.getByRole("heading",{name:"Family keepsake"})).toBeVisible();
});
test("a live layout with no known evidence shows an error and the sample option",async({page})=>{
await page.route("**/api/curate",async route=>{if(route.request().method()!=="POST"||route.request().postDataJSON().demo)return route.continue();await route.fulfill({status:200,headers:{"Content-Type":"text/plain","X-Relic-Mode":"live"},body:'root = Exhibit([a])\na = FactCard("invented")\n'})});
await page.goto("/?artifact=beetle-watch");
await expect(page.getByText("Couldn't curate this exhibition.")).toBeVisible();
await page.getByRole("button",{name:"View sample"}).click();
await expect(page.getByText("Material study",{exact:true})).toBeVisible();
});
test("an exported personal exhibition can be imported on another device",async({page,browser},testInfo)=>{
await page.goto("/");
await page.getByRole("button",{name:"Add artefact",exact:true}).click();
await page.locator('input[type=file]').setInputFiles("public/artefacts/beetle.jpg");
await page.getByLabel("Title",{exact:true}).fill("Family keepsake");
await page.getByLabel("What do you know about it?").fill("A keepsake preserved by my family.");
await page.getByRole("button",{name:"Curate my artefact"}).click();
await expect(page.getByRole("button",{name:"Save",exact:true})).toBeEnabled();
const downloading=page.waitForEvent("download");
await page.getByRole("button",{name:"Export",exact:true}).click();
const file=testInfo.outputPath("exhibit.json");await (await downloading).saveAs(file);
const other=await browser.newContext();const fresh=await other.newPage();
await fresh.goto("/");
await fresh.getByRole("button",{name:/My museum/}).click();
await fresh.locator('input[type=file]').setInputFiles(file);
await expect(fresh.getByText("Museum backup restored.")).toBeVisible();
await expect(fresh.getByRole("heading",{name:"Family keepsake"})).toBeVisible();
await fresh.getByRole("button",{name:/Overview · Sample/}).click();
await expect(fresh.getByText("A keepsake preserved by my family.").first()).toBeVisible();
await other.close();
});
test("the photo moves to a chosen detail and back",async({page})=>{
await page.goto("/?artifact=beetle-watch&lens=Engineering");
await expect(page.getByRole("button",{name:"Save",exact:true})).toBeEnabled();
const stage=page.locator(".stage");
await expect(stage).toHaveAttribute("data-focus","dial");
await page.getByRole("button",{name:"Enamel wing",exact:true}).click();
await expect(stage).toHaveAttribute("data-focus","wing");
await page.getByRole("button",{name:"Whole artefact"}).click();
await expect(stage).not.toHaveAttribute("data-focus");
await page.getByRole("button",{name:"Craftsmanship",exact:true}).click();
await page.getByRole("button",{name:"Enamel",exact:true}).click();
await expect(stage).toHaveAttribute("data-focus","wing");
});
test("tapping a curator question composes a new exhibition",async({page})=>{
await page.goto("/?artifact=beetle-watch");
await expect(page.getByText("Ask the curator",{exact:true})).toBeVisible();
const request=page.waitForRequest(r=>r.method()==="POST"&&r.url().endsWith("/api/curate"));
const question=page.locator(".next-questions button").first();const text=(await question.innerText()).trim();
await question.click();
expect((await request).postDataJSON().visitorIntent).toBe(text);
await expect(page.getByLabel("Curatorial question")).toHaveValue(text);
await expect(page.locator(".next-questions")).toBeVisible();
});
test("the wait tours the artefact, and reduced motion keeps it still",async({page})=>{
await page.route("**/api/curate",async route=>{if(route.request().method()==="POST")await new Promise(r=>setTimeout(r,2500));await route.continue()});
await page.goto("/?artifact=first-flight");
await expect(page.locator(".tour-caption")).toContainText("Orville Wright");
await expect(page.locator(".stage")).toHaveAttribute("data-focus","pilot");
await expect(page.locator(".tour-caption")).toHaveCount(0,{timeout:8000});
await page.emulateMedia({reducedMotion:"reduce"});
await page.reload();
await expect(page.locator(".tour-caption")).toContainText("Orville Wright");
await expect(page.locator(".stage")).not.toHaveAttribute("data-focus");
});
test("the flight replay runs in real time, then compares the fourth flight",async({page})=>{
await page.goto("/?artifact=first-flight&lens=Engineering");
await expect(page.getByRole("button",{name:"Save",exact:true})).toBeEnabled();
const started=Date.now();
await page.getByRole("button",{name:"Relive the flight"}).click();
await expect(page.locator(".relive")).toContainText("Real time");
await expect(page.locator(".relive")).toContainText("8× speed",{timeout:15000});
expect(Date.now()-started).toBeGreaterThan(11500);
await expect(page.getByText("7.1× farther, later the same day.")).toBeVisible({timeout:11000});
});
const found={id:"cma-117905",type:"Object",title:"Commemorative head",subtitle:"Sculpture · Nigeria",date:"1500s",origin:"Nigeria",image:"/artefacts/beetle.jpg",collection:"The Cleveland Museum of Art",rights:"Public domain (CC0)",facts:[{id:"overview",label:"About this work",value:"Sculpture",description:"A brass head.",sourceIds:["cma"],status:"documented"},{id:"owner-1",label:"Ownership record",value:"Royal Palace, Benin City",description:"Royal Palace, Benin City",sourceIds:["cma"],status:"documented"}],sources:[{id:"cma",title:"Commemorative head",institution:"The Cleveland Museum of Art",url:"https://clevelandart.org/art/1938.6"}],hotspots:[],events:[{id:"owner-1",date:"1897",factId:"owner-1"}],materials:[],metrics:[]};
test("a visitor finds a museum object, explores it, saves it and comes back",async({page})=>{
const records:string[]=[];
await page.route("**/api/museum?*",async route=>{const p=new URL(route.request().url()).searchParams;if(p.get("id")){records.push(p.get("id")!);return route.fulfill({json:{artifact:found}})}if(p.get("q")==="nothing")return route.fulfill({json:{artifacts:[],total:0}});if(p.get("q")==="broken")return route.fulfill({status:502,json:{error:"The museum's collection isn't responding. Try again in a moment."}});return route.fulfill({json:{artifacts:[found],total:8}})});
await page.route("**/api/curate",async route=>route.request().method()==="POST"?route.fulfill({status:200,headers:{"Content-Type":"text/plain","X-Relic-Mode":"live"},body:'root = Exhibit([a, b])\na = Timeline(["owner-1"])\nb = FactCard("overview")\n'}):route.continue());
await page.goto("/");
const box=page.getByLabel("Search the museum");
await box.fill("nothing");await box.press("Enter");await expect(page.getByText(/Nothing found for/)).toBeVisible();
await box.fill("broken");await box.press("Enter");await expect(page.getByText(/isn't responding/)).toBeVisible();
await page.getByRole("button",{name:"Benin",exact:true}).click();
await expect(page.getByText("Showing 1 of 8 matches for “Benin”")).toBeVisible();
await page.getByRole("button",{name:/Commemorative head/}).click();
await expect(page.getByRole("heading",{name:"Commemorative head",level:1})).toBeVisible();
await expect(page.getByText("Royal Palace, Benin City").first()).toBeVisible();
expect(page.url()).toContain("artifact=cma-117905");
await page.getByRole("button",{name:"Save",exact:true}).click();
await page.getByRole("button",{name:/Back to gallery/}).click();
await expect(page.getByText("Showing 1 of 8 matches for “Benin”")).toBeInViewport();
await page.goto("/");
await page.getByRole("button",{name:/My museum/}).click();
await page.getByRole("button",{name:/Commemorative head Overview · Live AI/}).click();
await expect(page.getByText("A brass head.")).toBeVisible();
expect(records).toEqual(["cma-117905"]);
await page.goto("/?artifact=cma-117905&lens=Provenance");
await expect(page.getByRole("heading",{name:"Commemorative head",level:1})).toBeVisible();
});

test("the opening scrolls through the beetle into the flight, and rests for reduced motion",async({page,browser})=>{
await page.goto("/");
const flight=page.getByRole("button",{name:"Open its exhibition"});
await expect(page.getByRole("button",{name:"Open Time in disguise"}).first()).toBeVisible();await expect(flight).toBeHidden();
const size=await page.evaluate(()=>{const s=document.querySelector<HTMLElement>(".opening")!;scrollTo({top:s.offsetHeight-innerHeight,behavior:"instant"});return document.documentElement.scrollWidth-innerWidth});
expect(size).toBe(0);
await expect(page.getByRole("heading",{name:"This flight lasted twelve seconds."})).toBeVisible();await expect(page.getByRole("heading",{name:"Everything worth remembering."})).toBeHidden();
await flight.click();await expect(page.getByRole("heading",{name:"Twelve seconds",exact:true})).toBeVisible();
await page.getByRole("button",{name:"RELIC gallery"}).click();await expect(page.getByRole("heading",{name:"Everything worth remembering."})).toBeVisible();
const calm=await browser.newContext({reducedMotion:"reduce"});const still=await calm.newPage();await still.goto("/");
expect(await still.evaluate(()=>document.querySelector<HTMLElement>(".opening")!.offsetHeight<=innerHeight+5)).toBe(true);
await still.mouse.wheel(0,300);await expect(still.getByRole("heading",{name:"Everything worth remembering."})).toBeVisible();await expect(still.getByRole("button",{name:"Open its exhibition"})).toBeHidden();await calm.close();
});

test("museum objects gain labelled parts, and manage without them",async({page})=>{
let labels:object[]=[{id:"part-netted-cap",label:"Netted cap",x:50,y:20,factId:"overview",note:"He wears a netted cap."},{id:"part-braids",label:"Braids",x:75,y:60,factId:"overview",note:"Braids frame his face."}];
await page.route("**/api/museum?*",route=>route.fulfill({json:{artifact:found}}));
await page.route("**/api/museum/labels?*",route=>labels.length?route.fulfill({json:{hotspots:labels}}):route.fulfill({status:502,json:{hotspots:[]}}));
await page.route("**/api/curate",route=>route.request().method()==="GET"?route.fulfill({json:{live:true}}):route.fulfill({status:200,headers:{"Content-Type":"text/plain","X-Relic-Mode":"live"},body:'root = Exhibit([a])\na = FactCard("overview")\n'}));
const tall={...found,image:"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="650" height="1200"><rect width="650" height="1200" fill="#987"/></svg>')};
await page.route("**/api/museum?*",route=>route.fulfill({json:{artifact:tall}}));
await page.goto("/?artifact=cma-117905");
await expect(page.locator(".marker")).toHaveCount(2);
const at=await page.evaluate(()=>{const photo=document.querySelector(".stage img")!.getBoundingClientRect(),m=document.querySelectorAll(".marker")[1].getBoundingClientRect();return[(m.x+m.width/2-photo.x)/photo.width,(m.y+m.height/2-photo.y)/photo.height]});
expect(at[0]).toBeCloseTo(.75,1);expect(at[1]).toBeCloseTo(.6,1);
await page.getByRole("button",{name:"Netted cap",exact:true}).click();
await expect(page.getByText("He wears a netted cap.")).toBeVisible();await expect(page.getByText(/Label positions found by AI/)).toBeVisible();
await page.getByRole("button",{name:"Braids",exact:true}).click();await expect(page.getByText("Braids frame his face.")).toBeVisible();
labels=[];await page.goto("/?artifact=cma-117905");await expect(page.getByText("A brass head.")).toBeVisible();
await expect(page.locator(".marker")).toHaveCount(0);await expect(page.getByText(/Label positions found by AI/)).toHaveCount(0);
});

test("shared links leave the opening without errors",async({page})=>{
const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
for(const id of ["beetle-watch","first-flight","beetle-watch","first-flight"]){await page.goto("/?artifact="+id);await expect(page.locator(".marker").first()).toBeVisible();await page.waitForTimeout(400)}
expect(errors).toEqual([]);
});

test("labels wait for a slow photo",async({page})=>{
let release=()=>{};const held=new Promise<void>(r=>release=r);
await page.route("**/artefacts/beetle.jpg",async route=>{await held;await route.continue()});
await page.goto("/?artifact=beetle-watch",{waitUntil:"commit"});
await expect(page.getByText("Material study",{exact:true})).toBeVisible();await expect(page.locator(".marker")).toHaveCount(0);
release();await expect(page.locator(".marker")).toHaveCount(3);
});
