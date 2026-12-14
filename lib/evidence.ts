export type DocumentPages = {
  number: string;
  url: string;
  pages: {num:number; text:string}[];
  truncated: boolean;
};

export const sections = {
  teraz: "Przed zmianą według uzasadnienia",
  projekt: "Co zaproponowano",
  za: "Argumenty za",
  przeciw: "Zastrzeżenia",
  wczesniej: "Wcześniejszy dokument",
  pozniej: "Późniejszy dokument",
  odpowiedz: "Odpowiedź"
};
export type Evidence = {section:keyof typeof sections; text:string; quote:string; page:number; number:string; url:string};
export const modes = {
  zasady:["teraz","projekt"],
  argumenty:["za","przeciw"],
  wersje:["wczesniej","pozniej"],
  pytanie:["odpowiedz"]
};
export type Mode=keyof typeof modes;
const clean=(s:string)=>s.replace(/\s+/g," ").trim();
export function citedItems(raw:unknown, docs:DocumentPages[], mode:Mode): Evidence[]{
  if(!Array.isArray(raw))return [];
  const items:Evidence[]=[];
  for(const candidate of raw){
    if(!candidate || typeof candidate!=="object")continue;
    const {section,text,source,page,quote}=candidate;
    if(!modes[mode].includes(section)||typeof text!=="string"||!text.trim()||typeof quote!=="string"||!Number.isInteger(source)||!Number.isInteger(page))continue;
    if(mode==="wersje" && source!==(section==="wczesniej"?0:1))continue;
    const doc=docs[source], original=doc?.pages.find(p=>p.num===page);
    const snippet=clean(quote);
    if(!original||snippet.length<12||snippet.length>300||!clean(original.text).includes(snippet))continue;
    if(items.filter(i=>i.section===section).length>=3 ||
       items.some(i=>i.section===section && i.page===page && i.quote===snippet))continue;
    items.push({section,text:text.slice(0,600),quote:snippet,page,number:doc.number,url:doc.url+"#page="+page});
  }
  if(mode==="wersje"&&!modes.wersje.every(s=>items.some(i=>i.section===s)))return [];
  return items;
}

// Porównanie jest dozwolone tylko w kierunku wcześniejszy → późniejszy druk tego procesu.
export function documentPair(reports:string[], pair:unknown) {
  const values=pair===undefined?reports.slice(-2):pair;
  if (!Array.isArray(values)||values.length!==2||values.some(v=>typeof v!=="string")) return null;
  const [a,b]=values.map(v=>reports.indexOf(v));
  return a>=0 && a<b ? [reports[a],reports[b]] : null;
}
