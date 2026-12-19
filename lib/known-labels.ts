/** Placed by the AI, checked by eye, and kept here so the suggested searches need no wait or model call.
 *  The sentence shown for each is still read from the museum's record. */
export const knownLabels:Record<string,{label:string;x:number;y:number;factId:string}[]>={
"cma-117905":[
  {"label":"Tubular beads","x":61.4,"y":21.2,"factId":"overview"},
  {"label":"Netted cap","x":47.5,"y":26.5,"factId":"overview"},
  {"label":"Facial features","x":44,"y":46.5,"factId":"overview"},
  {"label":"Slender braids","x":74.5,"y":54,"factId":"overview"},
  {"label":"Layered necklaces","x":48,"y":68,"factId":"overview"}
],
"cma-159023":[
  {"label":"Rope-like cords","x":47.4,"y":10.5,"factId":"aside"},
  {"label":"Glass beads","x":23.9,"y":25.5,"factId":"material-glass-beads"},
  {"label":"Beaded pouches","x":28.9,"y":49.5,"factId":"overview"},
  {"label":"Complex patterns","x":67.9,"y":42.5,"factId":"aside"},
  {"label":"Thin strands","x":83.3,"y":56.4,"factId":"aside"}
],
"cma-159011":[
  {"label":"Royal bird","x":48.5,"y":6.3,"factId":"overview"},
  {"label":"Glass beads","x":44.7,"y":31.4,"factId":"medium"},
  {"label":"Beaded strings","x":53.4,"y":59.8,"factId":"overview"}
],
"cma-156855":[
  {"label":"Clock face","x":49.7,"y":25.5,"factId":"overview"},
  {"label":"Lower dial face","x":49.7,"y":38.9,"factId":"inscription-0"},
  {"label":"Clock mechanism","x":45.3,"y":57.3,"factId":"overview"},
  {"label":"Carved wood panels","x":52.6,"y":80.9,"factId":"aside"}
],
"cma-119326":[
  {"label":"Silver","x":25.9,"y":51.9,"factId":"material-silver"},
  {"label":"Coat of arms","x":46.4,"y":62,"factId":"inscription-0"},
  {"label":"Wood","x":81.4,"y":53,"factId":"material-wood"}
]
};
/** The same objects' CC0 photos, unmodified. The museum's server can take over ten seconds when a
 *  page of search results loads at once, and labels cannot show before the photo does. */
export const localPhoto=(id:string)=>Object.hasOwn(knownLabels,id)?`/artefacts/${id}.jpg`:undefined;
