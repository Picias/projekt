"use client";
import {useState,useMemo,useRef} from "react";
import Link from "next/link";
import {compareVotes,type Comparison} from "@/lib/compass";
import {normalize} from "@/lib/civic";
import {handleShare} from "./ShareCardGenerator";
import {Rows} from "./actions";

export function Compass({cases}:{cases:Comparison[]}){
 const [topic,filter]=useState(""),[clubs,mode]=useState(false),[q,set]=useState("");
 const [min,minimum]=useState(Math.min(3,Math.max(cases.length,1))),[limit,more]=useState(30);
 const choices=[...new Set(cases.flatMap(c=>c.topics))];
 const entries=useMemo(()=>compareVotes(cases,topic,clubs),[cases,topic,clubs]);
 const matches=entries.filter(e=>e.votes.length>=min&&normalize(e.name).includes(normalize(q)));
 return <section className="stack"><div className="hrow"><button className="action" aria-pressed={!clubs} onClick={()=>mode(false)}>Posłowie</button><button className="action" aria-pressed={clubs} onClick={()=>mode(true)}>Kluby</button></div>
 <select aria-label="Temat porównania" className="field" value={topic} onChange={e=>filter(e.target.value)}><option value="">Wszystkie tematy</option>{choices.map(t=><option key={t}>{t}</option>)}</select>
 <input aria-label="Szukaj w wynikach" placeholder="Szukaj w wynikach" className="field" value={q} onChange={e=>set(e.target.value)}/>
 <label className="stack">Minimalna liczba porównanych głosowań
   <select className="field" value={min} onChange={e=>minimum(Number(e.target.value))}>
    {Array.from({length:Math.max(cases.length,1)},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}
   </select>
 </label>
 {cases.length>0&&cases.length<3&&<p className="dossier">To tylko {cases.length===1?"jedna sprawa":"dwie sprawy"}. Sprawdź konkretne decyzje przed wyciąganiem wniosków o poglądach.</p>}
 <div role="status" className="muted">Wyniki ({matches.length}) · posortowane według zgodności, potem liczby głosowań.</div>
 {matches.slice(0,limit).map(entry=><details key={entry.href+topic} className="panel prose-box">
   <summary>{entry.name} · {entry.votes.filter(v=>v.vote===v.mine).length} z {entry.votes.length} <span className="muted">{entry.votes.length>=3?" · "+entry.rate.toLocaleString("pl-PL")+"%":" · mała próba"}</span></summary>
   <div className="stack mt-4"><Link className="link" href={entry.href}>Otwórz profil →</Link>
   <Rows items={entry.votes.map(v=>({title:v.title,href:v.href,subtitle:"Ty · "+v.mine+" / "+entry.name+" · "+v.vote.replace("WSTRZYMAL_SIE","WSTRZYMANIE")}))}/>
   {entry.votes.length>=3&&<ShareMatch name={entry.name} topic={topic} rate={entry.rate} n={entry.votes.length}/>}</div>
 </details>)}
 {!matches.length&&entries.length>0&&<p>Brak wyników dla wybranych filtrów.</p>}
 {!entries.length&&<p className="muted">Brak porównywalnych głosów. Wyniki pojawiają się po udziale w sondzie i rozpoznaniu głosowania nad całością ustawy.</p>}
 {matches.length>limit&&<button className="action" onClick={()=>more(limit+30)}>Pokaż więcej ({limit} z {matches.length})</button>}</section>
}
function ShareMatch({name,topic,rate,n}:{name:string;topic:string;rate:number;n:number}){
 const ref=useRef<HTMLDivElement>(null);
 const [error,warn]=useState(false);
 return <><button className="action" onClick={()=>handleShare(ref.current).catch(()=>warn(true))}>Udostępnij grafikę z wynikiem</button>
 {error&&<p>Nie udało się zapisać grafiki.</p>}
 <div ref={ref} aria-hidden className="fixed top-0 -left-[9999px] w-[1080px] h-[1080px] p-24 text-white bg-[#101e34] flex flex-col justify-center gap-8">
 <b className="text-[54px]">SejmON · Mój kompas</b><strong className="text-[152px] text-[#65e8ac]">{rate.toLocaleString("pl-PL")}%</strong>
 <b className="text-[54px]">Moja zgodność · {name}</b><span className="text-[36px]">{topic||"Wszystkie tematy"} · Porównane głosowania: {n}</span></div></>
}
