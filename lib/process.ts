import {cache} from "react";
import { fetchSejmJson, SEJM_API_BASE, SEJM_TERM } from "./sejm-api";
import { resolveStageKey } from "./ustawa";

export type Stage = {date?:string; stageName?:string; stageType?:string; comment?:string; proposal?:string; printNumber?:string; children?:Stage[]; voting?:{sitting:number;votingNumber:number;topic?:string}};
export type Process = {description?:string; documentTypeEnum?:string;ELI?:string; eLI?:string; displayAddress?:string; closureDate?:string; changeDate?:string; passed?:boolean; stages?:Stage[]};
export type Act = {entryIntoForce?:string; promulgation?:string; comments?:string; status?:string; inForce?:string; title?:string};
export function flattenStages(stages:Stage[]=[]): Stage[] {
  return stages.flatMap(stage => [stage,...flattenStages(stage.children??[])]);
}
export function eliId(p:Process) {
  const eli = p.ELI ?? p.eLI ?? "";
  if (/^DU\/\d{4}\/\d+$/.test(eli)) return eli;
  const match=p.displayAddress?.match(/Dz\.?\s*U\.?\s*(\d{4}).*?poz\.?\s*(\d+)/i);
  return match ? "DU/"+match[1]+"/"+match[2] : null;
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
export function getAct(id:string) {
  return fetchSejmJson<Act>(SEJM_API_BASE+"/eli/acts/"+id,{revalidate:21600,timeoutMs:4500});
}
export const getProcess=cache((num:string)=>fetchSejmJson<Process>(processUrl(num),{revalidate:900,timeoutMs:4000}));
export function stageFor(process:Process|null,stored:string){
 return process&&(process.stages?.length||eliId(process)||process.closureDate||process.passed)?processStage(process):stored;
}
export async function legislativeRecord(num:string) {
  const process = await getProcess(num);
  const eli=process && eliId(process);
  const act=eli ? await getAct(eli) : null;
  return {process,eli,act,stages:flattenStages(process?.stages ?? [])};
}

export function reportNumbers(num:string,stages:Stage[]) {
  const found=stages.filter(s=>/sprawozdani|committee_?report/i.test([s.stageName,s.stageType].join(" ")))
    .map(s=>s.printNumber).filter((n):n is string=>!!n&&/^\d{1,7}(?:-[a-zA-Z0-9]+)?$/.test(n));
  return [...new Set([num,...found])];
}
export function actUrl(eli:string) {
  return "https://eli.gov.pl/eli/"+eli+"/ogl";
}
