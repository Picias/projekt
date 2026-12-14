import {plainTitle} from "./legislative-title";
import {normalize} from "./civic";

export function documentKind(title:string) {
 const t=normalize(title).replace(/\s+/g," ");
 if (/^(?:dodatkowe )?sprawozdanie/.test(t)) return "Sprawozdanie";
 if (/^autopoprawka/.test(t)) return "Autopoprawka";
 if (/^wniosek/.test(t)) return "Wniosek";
 if (/^(?:uchwala|.*?projekt uchwaly\b)/.test(t)) return "Uchwała lub projekt uchwały";
 if (/^(?:stanowisko|informacja|opinia|raport|uzasadnienie|poprawki|odpowiedz|obwieszczenie)/.test(t)) return "Dokument";
 return /\bprojekt ustawy\b/.test(t)?"Projekt ustawy":"Dokument";
}
export const isBill=(title:string)=>documentKind(title)==="Projekt ustawy";
export function searchTerms(q:string){
 const t=normalize(q).replace(/^druk\s+(nr\.?\s+)?(?=\d)/,"").trim();
 return {text:t, print:/^\d{1,7}(?:-[a-z]+)?$/.test(t)?t:""};
}
export function matchesDocument(title:string,number:string,query:string){
 const {text,print}=searchTerms(query);
 if(print) return normalize(number)===print;
 const t=normalize(title);
 if(text==="800+"||text==="800 plus")return /800\s*(?:\+|plus)|swiadczeni[a-z]* wychowawcz|pomocy panstwa w wychowywaniu dzieci/.test(t);
 return text.split(/\s+/).every(word=>t.includes(word));
}

export function sameProject(title:string,report:string){
 const base=normalize(title).replace(/^.*?projekt ustawy /,"").replace(/[. ]+$/,"");
 return base.length>24 && normalize(report).includes("projekcie ustawy "+base);
}

export function topicName(title:string){
 const short=title.replace(/^.*?projekt ustawy\s+/i,"")
   .replace(/^(?:zmieniającej ustawę )?o zmianie ustawy\s*(?:[–—-]\s*|o\s+)/i,"")
   .replace(/^o /i,"").replace(/\s+(?:oraz|i) (?:niektórych )?innych ustaw.*$/i,"").replace(/[.]+$/,"");
 if(/mediatorach sądowych/i.test(short))return "Mediacje sądowe i rejestr mediatorów";
 if(/ochronie zabytków i opiece nad zabytkami/i.test(short))return "Ochrona zabytków i opieka nad zabytkami";
 if(/polskiej akademii nauk/i.test(short))return "Zmiany w Polskiej Akademii Nauk";
 if(/budżetowej na rok \d{4}/i.test(short))return "Budżet państwa na "+short.match(/\d{4}/)?.[0]+" rok";
 return plainTitle(title);
}
export function publicDescription(description?:string|null){
 const s=description?.replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
 return s && s.length>12 ? s[0].toLocaleUpperCase("pl")+s.slice(1) : null;
}
