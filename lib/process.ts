import {cache} from "react";
import { fetchSejmJson, SEJM_API_BASE, SEJM_TERM } from "./sejm-api";
import { resolveStageKey } from "./ustawa";

export type Stage = {date?:string; stageName?:string; stageType?:string; comment?:string; proposal?:string; printNumber?:string; children?:Stage[]; voting?:{sitting:number;votingNumber:number;topic?:string}};
export type Process = {description?:string; documentTypeEnum?:string;ELI?:string; eLI?:string; displayAddress?:string; closureDate?:string; changeDate?:string; passed?:boolean; stages?:Stage[]};
export type Act = {type?:string;ELI?:string;entryIntoForce?:string; promulgation?:string; comments?:string; status?:string; inForce?:string; title?:string};
export function flattenStages(stages:Stage[]=[]): Stage[] {
  return stages.flatMap(stage => [stage,...flattenStages(stage.children??[])]);
}
export function eliId(p:Process, printNumber?:string) {
  const eli = p.ELI ?? p.eLI ?? "";
  const match=p.displayAddress?.match(/Dz\.?\s*U\.?\s*(\d{4}).*?poz\.?\s*(\d+)/i);
  const id=/^DU\/\d{4}\/\d+$/.test(eli)?eli:match?"DU/"+match[1]+"/"+match[2]:null;
  // Druk 127 X kadencji wskazuje na obwieszczenie o transporcie.
  // Ustawa z 21.12.2023 https://eli.gov.pl/eli/DU/2023/2777/ogl
  if(SEJM_TERM===10 && printNumber==="127" && id==="DU/2023/2778")return "DU/2023/2777";
  // W metadanych druku 2245 podano poprzedni rok. https://eli.gov.pl/eli/DU/2026/475/ogl
  if(SEJM_TERM===10 && printNumber==="2245" && id==="DU/2025/475")return "DU/2026/475";
  return id;
}

export function groupByAct<T extends {id:number;eli:string|null}>(rows:T[]){
  const groups=new Map<string,T[]>();
  for(const row of rows){
    const key=row.eli||"druk-"+row.id;
    const group=groups.get(key);
    if(group)group.push(row);
    else groups.set(key,[row]);
  }
  return [...groups.values()];
}
export function processStage(p:Process) {
  if (eliId(p)) return "opublikowana";
  const stages=flattenStages(p.stages ?? []);
  for (const stage of [...stages].reverse()){
    const s=[stage.stageType,stage.stageName].join(" ").toLowerCase();
    if(stage.stageType==="End" && stage.stageName?.trim().toLowerCase()==="odrzucono")return "odrzucona";
    // Komentarz może opisywać cudzy wniosek lub wcześniejszą decyzję.
    if (/senate_?position_?consideration|rozpatrzenie.*(?:uchwały|poprawek|stanowiska) senatu/.test(s)) return "sejm";
    if (/senate_?position|przekazan.*senat/.test(s)) {
      if(stage.children?.some(child=>child.stageType==="Referral"))return "sejm";
      return "senat";
    }
    if (/wycofa|withdrawal/.test(s)) return "wycofana";
    if (/veto|weto|odm[oó]w[aiy].*podpis|wniosek prezydenta.*ponowne/.test(s)) return "weto";
    if (/podpisano|podpisanie ustawy|prezydent podpisał|president_?signature/.test(s)) return "podpisana";
    if (/odrzuc(?:enie|ono|ił) projektu|projekt odrzucony/.test(s) && !/wniosek|głosowan|wnioskiem/.test(s)) return "odrzucona";
    if (/tribunal|trybunał/.test(s)) return "trybunał";
    if (/^.*(?:przekazano|przekazanie).*prezydent|to_?president/.test(s)) return "prezydent";
  }
  if (p.closureDate && !p.passed) return "zakończona";
  if (p.passed) return "uchwalona";
  for (const stage of [...stages].reverse()){
    const key=resolveStageKey(stage.stageName);
    if (key !== "projekt") return key;
  }
  return "projekt";
}
export const processUrl=(num:string)=>SEJM_API_BASE+"/sejm/term"+SEJM_TERM+"/processes/"+encodeURIComponent(num);
export function matchesAct(id:string,act:Act){
  return act.type==="Ustawa" && act.ELI===id;
}
// Główne terminy potwierdzone poza polem entryIntoForce w metadanych ELI.
export function entrySource(id:string){
  if(id==="DU/2024/1688")return {
    date:"2025-10-12",label:"Art. 26 ustawy i art. 1 decyzji Komisji (UE) 2025/1544",
    url:"https://eur-lex.europa.eu/eli/dec_impl/2025/1544/oj/pol"
  };
  if(id==="DU/2025/1446")return {
    date:"2025-11-06",label:"Art. 2 ustawy · po upływie 14 dni od ogłoszenia 22 października 2025 r.",
    url:"https://eli.gov.pl/api/acts/DU/2025/1446/text.pdf"
  };
}
export async function getAct(id:string) {
  const act=await fetchSejmJson<Act>(SEJM_API_BASE+"/eli/acts/"+id,{revalidate:21600,timeoutMs:4500});
  if(!act)return null;
  if(!matchesAct(id,act))return undefined;
  return {...act,entryIntoForce:act.entryIntoForce||entrySource(id)?.date};
}
export const getProcess=cache((num:string)=>fetchSejmJson<Process>(processUrl(num),{revalidate:900,timeoutMs:4000}));
export function stageFor(process:Process|null,stored:string){
 return process&&(process.stages?.length||eliId(process)||process.closureDate||process.passed)?processStage(process):stored;
}
export async function legislativeRecord(num:string) {
  const process = await getProcess(num);
  const eli=process && eliId(process,num);
  const act=eli ? await getAct(eli) : null;
  return {process,eli:act===undefined?null:eli,act,stages:flattenStages(process?.stages ?? [])};
}

export function reportNumbers(num:string,stages:Stage[]) {
  const found=stages.filter(s=>/sprawozdani|committee_?report/i.test([s.stageName,s.stageType].join(" ")))
    .map(s=>s.printNumber).filter((n):n is string=>!!n&&/^\d{1,7}(?:-[a-zA-Z0-9]+)?$/.test(n));
  return [...new Set([num,...found])];
}
export function actUrl(eli:string) {
  return "https://eli.gov.pl/eli/"+eli+"/ogl";
}
