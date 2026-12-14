"use client";
import {useState} from "react";
import Link from "next/link";
import {getClubLabel} from "@/lib/club-colors";
import {usePrefs} from "@/lib/preferences";
import {normalize} from "@/lib/civic";
import {formatVoteLabel} from "@/lib/mp-stats";

export type Seat={id:number;name:string;club:string;vote:string;district?:number};
const colors:Record<string,string>={YES:"#28c98b",NO:"#f76b81",ABSTAIN:"#facc55",ABSENT:"#8e9bb1",NO_VOTE:"#8e9bb1"};
const palette=["#5fb0ff","#f99346","#92d977","#ef7cab","#c192ff","#60dbd4","#efcf5d","#e36365","#9eb5d4","#e39970","#91a668","#b7cfeb"];
import {positions} from "@/lib/seats";
export {positions};
export function Hall({seats}:{seats:Seat[]}){
 const [mode,change]=useState(false),[own,focus]=useState(false),[id,set]=useState<number|null>(null),[q,search]=useState("");
 const [p]=usePrefs();
 const [group,filter]=useState("");
 const clubs=[...new Set(seats.map(r=>r.club))].sort();
 const list=[...seats].sort((a,b)=>(mode?a.club.localeCompare(b.club):a.vote.localeCompare(b.vote))||a.name.localeCompare(b.name,"pl"));
 const dimension=(s:Seat)=>mode?s.club:s.vote;
 const match=(s:Seat)=> (!own||!p.district||s.district===p.district)&&(!group||dimension(s)===group)&&normalize(s.name).includes(normalize(q));
 const filtered=list.filter(match);
 const selected=filtered.find(s=>s.id===id);
 const counts=new Map<string,number>();
 for(const seat of list) {
    if ((own&&p.district&&seat.district!==p.district)||!normalize(seat.name).includes(normalize(q))) continue;
    const k=dimension(seat);
    counts.set(k,(counts.get(k)??0)+1);
 }
 function color(s:Seat){return mode?palette[clubs.indexOf(s.club)%palette.length]:colors[s.vote]??"#94a3b8"}
 return <section className="panel stack">
  <h2 className="section-title">Sala sejmowa</h2>
  <div className="hrow"><button className="action" aria-pressed={!mode} onClick={()=>{change(false);filter("")}}>Głosy</button><button className="action" aria-pressed={mode} onClick={()=>{change(true);filter("")}}>Kluby</button>
    {p.district?<button className="action" aria-pressed={own} onClick={()=>focus(!own)}>Okręg {p.district}</button>:<Link href="/onboarding" className="link">Wybierz okręg</Link>}</div>
  <svg viewBox="0 0 544 284" role="img" aria-label="Schemat 460 miejsc. Dostępny także na liście poniżej.">
   {positions.map(([x,y],i)=>{const s=list[i];return <circle key={i} cx={x} cy={y} r={s&&s.id===id?7:5.7} stroke={s&&s.id===id?"currentColor":"none"} strokeWidth={2} fill={s?color(s):"currentColor"} opacity={!s?0.09:match(s)?1:.15} style={{cursor:s&&match(s)?"pointer":"default"}} onClick={()=>s&&match(s)&&set(s.id)}><title>{s?s.name+" · "+formatVoteLabel(s.vote):"Brak danych"}</title></circle>})}
   <text x="272" y="235" textAnchor="middle" fill="currentColor" fontSize="27" fontWeight="bold">{filtered.length}</text>
   <text x="272" y="257" textAnchor="middle" fill="currentColor" fontSize="14">z 460 miejsc</text>
  </svg>
  <div className="hrow">{(mode?clubs:[...new Set(list.map(s=>s.vote))]).map(k=><button type="button" className="action" key={k} aria-pressed={group===k} onClick={()=>filter(group===k?"":k)}><i className="size-3 rounded-full" style={{background:mode?palette[clubs.indexOf(k)%palette.length]:colors[k]??"#94a3b8"}}/>{mode?k:formatVoteLabel(k)} · {counts.get(k)??0}</button>)}</div>
  <p className="muted">Schemat według grup, bez przypisania do rzeczywistych foteli. Wybierz grupę, żeby ją wyróżnić, albo punkt, żeby zobaczyć głos.</p>
  {selected&&<Link className="action" href={"/poslowie/"+selected.id}>{selected.name} · {getClubLabel(selected.club)} · {formatVoteLabel(selected.vote)} →</Link>}
  <input value={q} onChange={e=>search(e.target.value)} className="field" placeholder="Znajdź posła na sali" aria-label="Znajdź posła na sali"/>
  {(group||q||own)&&<button className="link" onClick={()=>{filter("");search("");focus(false);set(null)}}>Wyczyść filtry</button>}
  <details open={!!q||own||!!group}><summary>Lista imienna ({filtered.length})</summary><div className="rows max-h-96 overflow-auto">{filtered.map(s=><Link key={s.id} href={"/poslowie/"+s.id}><div><strong>{s.name}</strong><small>{s.club}</small></div><b className="text-sm">{formatVoteLabel(s.vote)}</b></Link>)}</div></details>
 </section>
}
