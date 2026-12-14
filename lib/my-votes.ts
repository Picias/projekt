import {completeBallots} from "./compass";
import {isBill} from "./documents";
import {cache} from "react";
import {getSessionUserId} from "./supabase-server";
import {supabaseAdmin as db} from "./supabase-admin";
import {voteKind} from "./civic";
import {detectImpactAreas} from "./impact";
import {plainTitle} from "./legislative-title";
import {billVotes,fetchGlosyZProfilami} from "./glosowania-db";
import {mapWithConcurrency} from "./sejm-api";
import type {Comparison} from "./compass";

export const myVotes=cache(async()=>{
 const user=await getSessionUserId();
 if(!user)return null;
 const current=await db.from("citizen_votes").select("print_num,vote_type,created_at").eq("user_id",user).order("created_at",{ascending:false}).limit(150);
 const legacy=current.error?await db.from("glosy_obywateli").select("ustawa_id,typ_glosu,oddano_at").eq("user_id",user).order("oddano_at",{ascending:false}).limit(150):null;
 if(legacy?.error)throw Error("Nie udało się odczytać historii");
 const records=current.data?.map(v=>({key:String(v.print_num),mine:String(v.vote_type),date:v.created_at}))??legacy?.data?.map(v=>({key:String(v.ustawa_id),mine:String(v.typ_glosu),date:v.oddano_at}))??[];
 if(!records.length)return {history:[],cases:[] as Comparison[]};
 const column=current.error?"id":"numer_druku";
 const {data,error}=await db.from("ustawy").select("id,numer_druku,tytul_oficjalny,tagi").in(column,records.map(v=>v.key));
 if(error)throw Error("Nie udało się odczytać druków");
 const history=records.flatMap(r=>{
   const law=data?.find(u=>String(u[column])===r.key);
   return law&&isBill(law.tytul_oficjalny)?[{...r,id:law.id,title:plainTitle(law.tytul_oficjalny),topics:detectImpactAreas(law).map(t=>t.label),href:"/ustawy/"+law.id}]:[];
 });
 const results=await mapWithConcurrency(history.filter(r=>["ZA","PRZECIW"].includes(r.mine)).slice(0,40),4,async r=>{
    const final=(await billVotes(r.id)).filter(v=>voteKind(v)==="Całość ustawy");
    if(final.length!==1)return null;
    const v=final[0];
    const ballots=(await fetchGlosyZProfilami(v.id)).map(g=>({id:g.posel_id,name:g.imie_nazwisko,club:g.klub,vote:g.glos}));
    if(!completeBallots(v,ballots))return null;
    return {title:r.title,href:"/glosowania/"+v.sitting+"/"+v.numer_glosowania,mine:r.mine,topics:r.topics,ballots};
 });
 return {history,cases:results.filter(r=>r!==null)};
});
