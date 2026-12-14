import Link from "next/link";
import {SejmTabs} from "@/components/bottom-nav";
import {Rows,Retry} from "@/components/actions";
import {fetchSejmJson} from "@/lib/sejm-api";
import {sejm} from "@/lib/groups";
import {formatDataGlosowania,type Glosowanie} from "@/lib/glosowania";
import type {VotingDetails} from "@/lib/sejm-voting";
import {voteKind,normalize} from "@/lib/civic";
import {supabaseAdmin as db} from "@/lib/supabase-admin";
export default async function Page({searchParams}:{searchParams:Promise<{q?:string;s?:string;typ?:string;ile?:string}>}){
 const params=await searchParams;
 const q=typeof params.q==="string"?params.q.slice(0,100):"";
 const sessions=await fetchSejmJson<{proceeding:number}[]>(sejm+"/votings",300);
 const options=[...new Set((sessions??[]).map(s=>s.proceeding).filter(Boolean))].sort((a,b)=>b-a);
 const selected=Number(params.s);
 const sitting=Number.isSafeInteger(selected)&&selected>0?selected:options[0];
 const live=sitting?await fetchSejmJson<VotingDetails[]>(sejm+"/votings/"+sitting,120):null;
 let saved:Glosowanie[]=[];
 if(!live?.length){
   let query=db.from("glosowania").select("*").order("data_glosowania",{ascending:false,nullsFirst:false});
   if(sitting)query=query.eq("sitting",sitting);
   saved=(await query.limit(500)).data??[];
 }
 const votes=live?.length?[...live].sort((a,b)=>(b.votingNumber??0)-(a.votingNumber??0)).map(v=>({tytul:v.title??"",temat:v.topic??v.description??null,data_glosowania:v.date,sitting:v.sitting??sitting,numer_glosowania:v.votingNumber})):saved;
 const matches=votes.filter(v=>normalize(v.tytul+" "+(v.temat??"")+" "+v.numer_glosowania).includes(normalize(q))&&(!params.typ||params.typ===voteKind(v)));
 const limit=Math.min(matches.length,Math.max(30,Math.floor(Number(params.ile)||30)));
 return <div className="page"><SejmTabs/><h1>Głosowania</h1>
 <Link className="link" href="/glosowania/archiwum">Szukaj po tytule i datach w całej kadencji →</Link>
 <p className="muted">{live?.length?"Wybierz posiedzenie i sprawdź, nad czym dokładnie głosowano.":"Pokazujemy dostępne wyniki z bazy SejmON powiązane z drukami."}</p>
 <form className="stack"><input className="field" placeholder="Temat lub numer głosowania" name="q" defaultValue={q} aria-label="Szukaj głosowania"/>
 <div className="two"><select aria-label="Posiedzenie" className="field" name="s" defaultValue={sitting}>{options.length?options.map(n=><option key={n} value={n}>Posiedzenie {n}</option>):<option value="">Ostatnie głosowania</option>}</select>
 <select aria-label="Rodzaj głosowania" className="field" name="typ" defaultValue={params.typ??""}><option value="">Wszystkie rodzaje</option>{["Całość ustawy","Poprawka lub wniosek","Wniosek o odrzucenie","Inne głosowanie"].map(t=><option key={t}>{t}</option>)}</select></div>
 <button className="primary">Pokaż głosowania</button></form>
 {votes.length===0?<Retry/>:!matches.length?<p>Nie znaleziono pasujących głosowań.</p>:<><h2>Wyniki ({matches.length})</h2><Rows items={matches.slice(0,limit).map(v=>({title:[v.temat,v.tytul].filter(Boolean).join(" · ")||"Głosowanie",href:"/glosowania/"+v.sitting+"/"+v.numer_glosowania,subtitle:"Nr "+v.numer_glosowania+" · "+voteKind(v)+" · "+formatDataGlosowania(v.data_glosowania)}))}/>
 {matches.length>limit&&<Link className="action" href={"/glosowania?"+new URLSearchParams({q,s:String(sitting??""),typ:params.typ??"",ile:String(limit+30)})}>Pokaż więcej</Link>}</>}
 </div>
}
