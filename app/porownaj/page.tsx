import Link from "next/link";
import {supabaseAdmin as db} from "@/lib/supabase-admin";
import {fetchMpProfileBundleFromDb} from "@/lib/mp-db";
import {readStoredSpeeches} from "@/lib/speeches-store";
import {compareRecords} from "@/lib/comparison";
import {formatVoteLabel} from "@/lib/mp-stats";
import {myVotes} from "@/lib/my-votes";
import {compareVotes} from "@/lib/compass";
import {Retry} from "@/components/actions";
import {SelectMps} from "@/components/select-mps";
export default async function Page({searchParams}:{searchParams:Promise<{id?:string|string[];q?:string;s?:string;widok?:string;strona?:string;od?:string;do?:string}>}){
 const params=await searchParams;
 const param=params.id;
 const ids=[...new Set((Array.isArray(param)?param:[param]).map(Number).filter(n=>Number.isSafeInteger(n)&&n>0))].slice(0,4);
 const {data}=await db.from("poslowie").select("id,imie_nazwisko,partia").order("nazwisko");
 const list=data??[];
 const people=ids.flatMap(id=>list.filter(p=>p.id===id));
 const compass=people.length>=2?await myVotes().catch(()=>null):null;
 const matches=compareVotes(compass?.cases??[]);
 const date=(s?:string)=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))?s:"";
 const start=date(params.od),end=date(params.do);
 const invalid=!!start&&!!end&&start>end;
 const profiles=people.length>=2?await Promise.all(people.map(async p=>{
   const [bundle,speeches]=await Promise.all([fetchMpProfileBundleFromDb(p.id,p.partia).catch(()=>null),readStoredSpeeches(p.id).catch(()=>null)]);
   const agreement=matches.find(m=>m.href==="/poslowie/"+p.id);
   const history=bundle?.stats.recentVotes??[];
   const period=history.length?[history.at(-1)?.date?.slice(0,10),history[0]?.date?.slice(0,10)].join(" – "):null;
   const votes=history.filter(v=>(!start||(v.date||"").slice(0,10)>=start)&&(!end||!!v.date&&v.date.slice(0,10)<=end));
   return {...p,votes,available:!!bundle,period,attendance:bundle?.stats.attendancePercent,cells:[p.partia,bundle?.stats.attendancePercent==null?null:bundle.stats.attendancePercent.toLocaleString("pl-PL")+"% · "+bundle.stats.participatedVotings+"/"+bundle.stats.totalVotings,speeches?.length,bundle?.stats.interpellationCount,bundle?.club.rate==null?null:bundle.club.rate+"% ("+bundle.club.total+")",agreement?agreement.rate+"% ("+agreement.votes.length+")":null,bundle?.refreshed?.slice(0,10),period,history.length||null]};
 })):[];
 const q=typeof params.q==="string"?params.q.slice(0,100):"";
 const sessions=[...new Set(profiles.flatMap(p=>p.votes.map(v=>v.sitting)))].sort((a,b)=>b-a);
 const sitting=sessions.includes(Number(params.s))?Number(params.s):0;
 const {rows,same,total,rate}=compareRecords(profiles.map(p=>p.votes),q,sitting);
 const mode=params.widok==="rozne"?"rozne":params.widok==="wspolne"?"wspolne":"wszystkie";
 const filtered=rows.filter(r=>mode==="wszystkie" || (r.complete && (mode==="wspolne" || !r.unanimous)));
 const pages=Math.max(1,Math.ceil(filtered.length/25));
 const page=Math.min(pages,Math.max(1,Math.floor(Number(params.strona)||1)));
 function pageLink(n:number){
   const url=new URLSearchParams({q,od:start,do:end,s:String(sitting),widok:mode,strona:String(n)});
   for(const p of profiles)url.append("id",String(p.id));
   return "/porownaj?"+url+"#glosy";
 }
 return <div className="page"><h1>Porównaj posłów</h1><p className="muted">Wybierz od dwóch do czterech osób. Liczby w nawiasach oznaczają liczbę porównanych głosowań.</p>
 {!list.length?<Retry/>:<SelectMps key={ids.join(",")} list={list} initial={people.map(p=>p.id)}/>}
 {profiles.length>0&&<><div className="scroll-table panel"><table><thead><tr><th>Wskaźnik</th>{profiles.map(p=><th key={p.id}><Link className="link" href={"/poslowie/"+p.id}>{p.imie_nazwisko}</Link></th>)}</tr></thead>
 <tbody>{["Klub","Frekwencja","Wystąpienia w archiwum","Interpelacje","Zgodność z klubem","Zgodność z Tobą","Aktualizacja frekwencji","Historia głosów","Wpisy w historii"].map((name,i)=><tr key={name}><td>{name}</td>{profiles.map(p=><td key={p.id}>{p.cells[i]??"—"}</td>)}</tr>)}
 </tbody></table></div>
 {profiles.some(p=>!p.available)&&<Retry>Nie udało się odczytać całej historii. Porównanie jest niepełne.</Retry>}
 <section className="panel stack"><h2>Frekwencja w zapisanej próbie</h2>
  {profiles.map(p=><div key={p.id} className="stack"><div className="section-title"><span>{p.imie_nazwisko}</span><small>{p.attendance==null?"—":p.attendance.toLocaleString("pl-PL")+"%"}</small></div>
  {p.attendance!=null&&<div className="meter"><span style={{width:p.attendance+"%"}}/></div>}</div>)}
  <p className="muted">Dane zbiorcze mogą być starsze niż historia. Filtry poniżej zmieniają wyłącznie porównanie głosów.</p></section>
 <section className="stack" id="glosy">
   <h2>Jak często głosują tak samo?</h2>
   <form className="panel stack" action="/porownaj#glosy">
    {profiles.map(p=><input type="hidden" name="id" key={p.id} value={p.id}/>)}
    <input className="field" placeholder="Temat lub numer, np. 3/4" aria-label="Temat lub numer głosowania" name="q" defaultValue={q}/>
    <div className="two">
      <select aria-label="Posiedzenie" className="field" name="s" defaultValue={sitting}><option value="0">Wszystkie posiedzenia</option>{sessions.map(s=><option key={s} value={s}>Posiedzenie {s}</option>)}</select>
      <select aria-label="Pokaż głosy" className="field" name="widok" defaultValue={mode}><option value="wszystkie">Wszystkie głosy</option><option value="wspolne">Wszyscy głosowali</option><option value="rozne">Tylko rozbieżności</option></select>
    </div>
    <div className="two"><label>Od<input type="date" name="od" className="field" defaultValue={start}/></label>
   <label>Do<input type="date" name="do" className="field" defaultValue={end}/></label></div>
   {invalid&&<p role="alert">Data początkowa musi poprzedzać lub być równa końcowej.</p>}
   <button className="primary">Filtruj historię</button>
   </form>
   {rate!==null?<div className="panel stack">
     <p><strong className="text-2xl">{rate.toLocaleString("pl-PL")}%</strong> zgodności · {same} z {total} wspólnych głosowań</p>
     <div className="meter"><span style={{width:rate+"%"}}/></div>
     <p className="muted">Dla wybranego tematu i posiedzenia wszyscy zagłosowali identycznie {same} razy. Różnice wystąpiły {total-same} razy. Pomijamy nieobecności i niepełne wyniki. Wstrzymanie się liczy się jako głos.</p>
   </div>:<p>Brak wspólnych głosowań w wybranym zakresie.</p>}
   <h2>Historia ({filtered.length})</h2>
   {filtered.length>0&&<div className="stack">{filtered.slice((page-1)*25,page*25).map(({key,event,votes})=>
     <article className="panel stack" key={key}>
       <small className="muted">Nr {key} · {event.date?.slice(0,10)}</small>
       <Link className="link" href={"/glosowania/"+key}>{[event.topic,event.title].filter(Boolean).join(" · ")||"Zobacz głosowanie"} →</Link>
       {profiles.map((p,i)=><div className="flex justify-between gap-2" key={p.id}>
         <span>{p.imie_nazwisko}</span><b className="text-right">{votes[i]?formatVoteLabel(votes[i]!):"—"}</b>
       </div>)}
     </article>)}</div>}
   {pages>1&&<nav aria-label="Historia głosowań" className="hrow">{page>1&&<Link className="action" href={pageLink(page-1)}>Wstecz</Link>}Strona {page} z {pages}{page<pages&&<Link className="action" href={pageLink(page+1)}>Dalej</Link>}</nav>}
 </section>
 <p className="muted">Kreska oznacza brak danych. Ostatnie dostępne głosowania mogą obejmować różne okresy. Wystąpienia obejmują zapisane nagrania. <Link className="link" href="/przewodnik">Metodologia</Link></p></>}
 </div>
}
