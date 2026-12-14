"use client";
import {useState} from "react";
import Link from "next/link";
import {Bell,Check} from "lucide-react";
import {usePrefs} from "@/lib/preferences";
import {normalize} from "@/lib/civic";
import {matchingBills,type TrackedBill} from "@/lib/monitor";
import {Rows} from "./actions";

export function TrackPhrase({phrase}:{phrase:string}){
  const [p,update]=usePrefs();
  const saved=p.phrases.some(item=>normalize(item)===normalize(phrase));
  return <button aria-pressed={saved} className="action" onClick={()=>update({
    phrases:saved?p.phrases.filter(item=>normalize(item)!==normalize(phrase)):[...p.phrases,phrase],
    alerts:!saved&&!p.alerts.includes("monitor")?[...p.alerts,"monitor"]:p.alerts
  })}>{saved?<Check size={16}/>:<Bell size={16}/>}{saved?"Przestań śledzić":"Śledź"} „{phrase}”</button>;
}

export function BillMonitor({bills,today}:{bills:TrackedBill[];today:string}){
  const [p,update]=usePrefs();
  const [phrase,set]=useState("");
  const q=phrase.trim().replace(/\s+/g," ");
  const exists=p.phrases.some(t=>normalize(t)===normalize(q));
  const results=matchingBills(bills,p.phrases,today);
  return <section id="monitor" className="panel stack">
    <h2>Monitoruj własny temat</h2>
    <p className="muted">Dodaj fragment tytułu. Sprawdzamy 75 ostatnich projektów w bazie. Pierwsze dopasowanie i zmiany etapu trafią do powiadomień. Frazy są zapisane na tym urządzeniu.</p>
    <form className="stack" onSubmit={e=>{
      e.preventDefault();
      if(exists||q.length<3)return;
      update({phrases:[...p.phrases,q],alerts:p.alerts.includes("monitor")?p.alerts:[...p.alerts,"monitor"]});
      set("");
    }}>
      <input className="field" placeholder="Np. transport publiczny" aria-label="Fraza w tytule druku" minLength={3} maxLength={70} value={phrase} onChange={e=>set(e.target.value)}/>
      <button className="primary" disabled={q.length<3||exists}>{exists?"Już obserwujesz":"Dodaj i włącz alerty"}</button>
    </form>
    {p.phrases.length>0&&<>
      <div className="hrow">{p.phrases.map(t=><TrackPhrase phrase={t} key={t}/>)}</div>
      {!p.alerts.includes("monitor")&&<Link className="link" href="/ustawienia">Alerty wyłączone · Ustawienia →</Link>}
      <p role="status">Pasujące projekty ({results.length})</p>
      {results.length>0&&<Rows items={results}/>}
      <p className="muted">Dopasowanie tytułu nie przesądza o realizacji obietnicy. Sprawdź treść projektu i etap prac.</p>
    </>}
  </section>
}
