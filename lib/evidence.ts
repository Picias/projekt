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

export function unchangedReport(docs:DocumentPages[]){
  if(docs.length!==2||!/^\d{1,7}(?:-[a-zA-Z0-9]+)?$/.test(docs[0].number))return null;
  const report=docs[1];
  if(report.truncated||report.pages.length!==1)return null;
  const page=report.pages[0];
  const text=clean(page.text);
  const match=text.match(/uchwalić raczy projekt ustawy z druku nr (\d+(?:-[a-zA-Z0-9]+)?) bez poprawek\./i);
  if(!match||match[1]!==docs[0].number||!text.includes("wnosi:"))return null;
  return {number:report.number,page:page.num,quote:match[0],url:report.url+"#page="+page.num};
}

// Krytyka wcześniejszych przepisów w uzasadnieniu nie jest sprzeciwem wobec projektu.
function mentionsObjection(quote:string){
  const s=quote.toLocaleLowerCase("pl");
  if(/bez zastrzeżeń|nie (?:wnosi|zgłasza|budzi)\S* (?:\S+ ){0,2}(?:zastrzeżeń|wątpliwości|uwag)/u.test(s))return false;
  return /projekt|proponowan|propozycj|nowelizacj|przewidzian[ey] zmian/u.test(s)
    && /zastrzeże|sprzeciw|krytyk|negatywn|narusz|niezgodn|wątpliwoś|ryzyk|odrzuceni|nie popier|przeciwn/u.test(s);
}

// Model wybiera identyfikator. Cytat i numer strony odczytujemy z oryginalnego PDF.
export function sourcePassages(docs:DocumentPages[]){
  let id=0;
  return docs.flatMap((doc,source)=>doc.pages.flatMap(({num,text})=>{
    const parts=[];
    let remaining=clean(text);
    while(remaining.length>=12){
      let end=remaining.length;
      if(end>280){
        const head=remaining.slice(0,280);
        const stop=head.lastIndexOf(". ");
        end=stop>=90?stop+1:head.lastIndexOf(" ");
        if(end<90)end=280;
      }
      parts.push({id:++id,source,page:num,quote:remaining.slice(0,end)});
      remaining=remaining.slice(end).trimStart();
    }
    return parts;
  }));
}

export function evidenceFromPassages(raw:unknown, docs:DocumentPages[], mode:Mode, passages:ReturnType<typeof sourcePassages>){
  if(!Array.isArray(raw))return [];
  return citedItems(raw.flatMap(item=>{
    const p=Number.isInteger(item?.id)?passages[item.id-1]:undefined;
    // Przy argumentach pokazujemy sam cytat. Model wybiera fragment i stronę sporu.
    return p&&item.id===p.id?[{...p,section:item.section,text:mode==="argumenty"?p.quote:item.text}]:[];
  }),docs,mode);
}

// Awaryjnie pokaż fragmenty odpowiadające słowom pytania, bez interpretacji modelu.
export function matchingPassages(question:string,docs:DocumentPages[],passages:ReturnType<typeof sourcePassages>){
  const words=(s:string)=>s.toLocaleLowerCase("pl").match(/[\p{L}\d]+/gu)??[];
  const terms=[...new Set(words(question).filter(w=>w.length>=5&&!/^(które|jakie|który|jakiego|projekt|ustaw|stron|zgodnie|podaj|druk|przepis|dotycz|zmian)/.test(w)).map(w=>w.slice(0,6)))];
  if(!terms.length)return [];
  const matches=passages.map(p=>{
    const tokens=words(p.quote);
    return {p,score:terms.filter(t=>tokens.some(w=>w.startsWith(t))).length};
  }).filter(m=>m.score>=Math.min(2,terms.length)).sort((a,b)=>b.score-a.score).slice(0,2);
  return matches.map(({p})=>({number:docs[p.source].number,page:p.page,quote:p.quote,url:docs[p.source].url+"#page="+p.page}));
}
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
    if(section==="przeciw"&&!mentionsObjection(snippet))continue;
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
