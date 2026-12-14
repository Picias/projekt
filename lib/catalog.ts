import {supabaseAdmin as db} from "./supabase-admin";
import {isBill,matchesDocument} from "./documents";
import type {Ustawa} from "./ustawa";

export type PrintRow=Pick<Ustawa,"id"|"numer_druku"|"tytul_oficjalny"|"autor"|"data_wplywu"|"etap_legislacyjny"|"tagi"|"zaktualizowano_at">;
const fields="id,numer_druku,tytul_oficjalny,autor,data_wplywu,etap_legislacyjny,tagi,zaktualizowano_at";
async function page(offset:number){
 const {data,error,count}=await db.from("ustawy").select(fields,offset===0?{count:"exact"}:{})
   .order("data_wplywu",{ascending:false,nullsFirst:false}).order("id",{ascending:false})
   .range(offset,offset+999);
 if(error||!data) throw Error("Nie udało się odczytać wykazu druków");
 return {data:data as PrintRow[],count};
}
async function loadCatalog(){
 const {data,count}=await page(0);
 if(count===null)throw Error("Brak liczby druków");
 if(count===data.length)return data;
 if(!data.length)throw Error("Brak strony katalogu");
 const pages=await Promise.all(Array.from({length:Math.ceil(count/data.length)-1},(_,i)=>page((i+1)*data.length)));
 const all=data.concat(...pages.map(p=>p.data));
 if(new Set(all.map(row=>row.id)).size!==count)throw Error("Niepełny katalog");
 return all;
}
// Only public metadata, never sessions, subscriptions or survey answers.
let snapshot:{until:number;data:Promise<PrintRow[]>}|undefined;
export function catalog(){
 if(!snapshot||snapshot.until<Date.now()){
  const data=loadCatalog();
  snapshot={until:Date.now()+120000,data};
  data.catch(()=>{if(snapshot?.data===data)snapshot=undefined});
 }
 return snapshot.data;
}
export async function searchPrints(q:string){
 const rows=await catalog().catch(()=>null);
 if(!rows)return {data:[],error:true};
 const matches=rows.filter(l=>matchesDocument(l.tytul_oficjalny,l.numer_druku,q));
 return {data:matches.sort((a,b)=>Number(isBill(b.tytul_oficjalny))-Number(isBill(a.tytul_oficjalny))).slice(0,30),error:false};
}
