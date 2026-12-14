"use client";
import {ReadingSwitch} from "./reading";
import {matchingBills,type TrackedBill} from "@/lib/monitor";
import {useEffect,useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ArrowRight, MapPin, Check, Bell} from "lucide-react";
import {alertNames, type Notice, type AlertKind, usePrefs, toggle} from "@/lib/preferences";
import {IMPACT_AREAS,IMPACT_AREA_KEYS,type ImpactAreaKey} from "@/lib/impact";
import {findDistricts,pkw} from "@/lib/districts";
import {Rows} from "./actions";
import type {news} from "@/lib/feed";
import {useAuthUser} from "@/lib/use-auth-user";
import {useSubscriptionsVersion} from "@/lib/use-watched-ustawy";

export function SettingsBridge(){
  const [p,update]=usePrefs();
  const user=useAuthUser();
  const revision=useSubscriptionsVersion();
  useEffect(()=>{
    document.documentElement.classList.toggle("light",p.light);
    document.documentElement.classList.toggle("large",p.large);
  },[p.light,p.large]);
  useEffect(()=>{
    if(user===undefined)return;
    const owner=user?.id??"guest";
    if(p.owner!==owner){update({owner,notices:[],snap:{},unread:0});return}
    let cancelled=false;
    const refresh=async()=>{
      try{
        const res=await fetch("/api/feed",{cache:"no-store"});
        if(!res.ok)return;
        const data:{today:string;bills:TrackedBill[];owner:string;items:(Notice&{topics?:ImpactAreaKey[]})[]}=await res.json();
        if(cancelled||data.owner!==owner)return;
        const incoming=data.items.filter(x=>p.alerts.includes(x.kind)&&(!x.topics||x.topics.some(t=>p.topics.includes(t))));
        if(p.alerts.includes("monitor"))incoming.push(...matchingBills(data.bills,p.phrases,data.today));
        const fresh=incoming.filter(x=>!p.snap[x.key]).sort((a,b)=>b.date.localeCompare(a.date));
        if(!fresh.length)return;
        const notices=[...fresh,...p.notices].slice(0,80);
        update({notices,unread:Math.min(notices.length,p.unread+fresh.length),snap:Object.fromEntries([...incoming,...notices].map(x=>[x.key,x.date]))});
        if(p.desktop && p.notices.length && "Notification" in window && Notification.permission==="granted"){
          new Notification("SejmON",{body:"Masz nowe wiadomości w aplikacji.",tag:"sejmon"});
        }
      }catch{ /* połączenie zostanie ponowione */ }
    };
    void refresh();
    const id=setInterval(refresh,180000);
    return ()=>{cancelled=true;clearInterval(id)}
  },[user,p,revision,update]);
  return null;
}

export function DistrictSummary(){
  const [prefs]=usePrefs();
  const district=findDistricts("").find(d=>d.id===prefs.district);
  return <section className="panel stack">
    <h2 className="section-title"><span className="hrow"><MapPin size={19}/> {district?"Okręg "+district.id+" · "+district.name:"Kto Cię reprezentuje?"}</span>
      <Link href="/wiecej#okreg" className="link">{district?"Pokaż posłów →":"Wybierz okręg →"}</Link>
    </h2>
    {!district && <p className="muted">Znajdź swoich przedstawicieli po nazwie miasta lub powiatu. W sali sejmowej możesz wyróżnić ich głosy.</p>}
  </section>
}

export function DistrictSearch({onChoose}:{onChoose?:(n:number)=>void}){
  const [p,update]=usePrefs();
  const [q,set]=useState("");
  const matches=findDistricts(q);
  const current=findDistricts("").find(x=>x.id===p.district);
  function choose(n:number){update({district:n});onChoose?.(n);set("")}
  return <div className="stack">
    {current&&<div className="hrow"><MapPin size={17}/>Okręg {current.id} · {current.name}<button className="link" onClick={()=>choose(0)}>Usuń</button></div>}
    <input className="field" placeholder="Np. Swarzędz lub powiat poznański" aria-label="Miejscowość, powiat lub numer okręgu" value={q} onChange={e=>set(e.target.value)}/>
    {q&&<div className="stack max-h-60 overflow-auto">{matches.map(m=><button className="action" key={m.id} onClick={()=>choose(m.id)}>{m.match&&m.match!==m.name?m.match+" · ":""}{m.id}. {m.name}</button>)}{!matches.length&&<p>Spróbuj wpisać nazwę powiatu lub numer okręgu.</p>}</div>}
    <p className="muted">Wyszukaj powiat, miasto na prawach powiatu lub jedną z wybranych miejscowości. Sprawdź <a href={pkw} target="_blank" rel="noreferrer" className="link">granice według PKW</a>.</p>
  </div>
}
function Topics(){
  const [p,update]=usePrefs();
  return <div className="hrow">{IMPACT_AREA_KEYS.map(t=><button key={t} className="action" aria-pressed={p.topics.includes(t)} onClick={()=>update({topics:toggle(p.topics,t)})}>{p.topics.includes(t)&&<Check size={16}/>}{IMPACT_AREAS[t].label}</button>)}</div>
}
function Alerts(){
  const [p,update]=usePrefs();
  const [feedback,set]=useState("");
  return <div className="stack">{(Object.keys(alertNames) as AlertKind[]).map(t=><label key={t} className="hrow py-1"><input className="size-5 accent-emerald-500" type="checkbox" checked={p.alerts.includes(t)} onChange={()=>update({alerts:toggle(p.alerts,t)})}/>{alertNames[t]}</label>)}
    <Link href="/obietnice#monitor" className="link">Wybierz frazy do monitorowania →</Link>
    <p className="muted">Nowości pojawią się w centrum przy otwarciu aplikacji i co 3 minuty, gdy jest uruchomiona.</p>
    <button className="action" onClick={async()=>{
      if(p.desktop){update({desktop:false});return}
      if(!("Notification" in window)){set("Urządzenie nie obsługuje alertów przeglądarki.");return}
      const ok=await Notification.requestPermission()==="granted";
      update({desktop:ok});set(ok?"":"Sprawdź zgodę w ustawieniach przeglądarki.");
    }}><Bell size={17}/>{p.desktop?"Wyłącz":"Włącz"} alerty przeglądarki</button>
    {feedback&&<p role="status">{feedback}</p>}
  </div>
}
export function Setup({nextPath="/",wizard=false}:{nextPath?:string;wizard?:boolean}){
  const [p,update]=usePrefs();
  const [step,go]=useState(0);
  const router=useRouter();
  const stages=["Co Cię interesuje?","Twój okręg","Powiadomienia"];
  function done(){try{localStorage.setItem("sejmon:intro","done")}catch{}router.replace(nextPath)}
  return <section className="stack">
    {wizard&&<div className="section-title"><span className="overline">Krok {step+1} z 3</span><button className="link" onClick={done}>Pomiń konfigurację</button></div>}
    {wizard&&<div className="meter" role="progressbar" aria-label="Konfiguracja" aria-valuenow={step+1} aria-valuemax={3}><span style={{width:((step+1)*100/3)+"%"}}/></div>}
    <p className="muted">Preferencje zapisujemy tylko na tym urządzeniu. Każdy wybór możesz zmienić w „Mój Sejm”.</p>
          {(!wizard||step===0)&&<div className="stack"><h2>Jak chcesz czytać?</h2><ReadingSwitch/><p className="muted">W skrócie zobaczysz najważniejsze zmiany. Szczegóły pokazują pełne tytuły, etapy i źródła.</p></div>}
      {stages.map((s,i)=>wizard&&i!==step?null:<section key={s} className="panel stack"><h2 className="section-title">{s}</h2>{i===0?<Topics/>:i===1?<DistrictSearch/>:<Alerts/>}</section>)}
    {wizard&&step===2&&<section className="panel stack"><h2>Twój wybór</h2>
      <p>{p.topics.map(k=>IMPACT_AREAS[k].label).join(" · ") || "Bez wybranych tematów"}</p>
      <p className="muted">{p.district?"Okręg "+p.district:"Bez wybranego okręgu"} · Włączone kategorie powiadomień: {p.alerts.length}</p>
    </section>}
    {wizard?<div className="hrow">{step>0&&<button className="action" onClick={()=>go(step-1)}>Wstecz</button>}<button className="primary" onClick={()=>step===2?done():go(step+1)}>{step===2?"Gotowe":"Dalej"}<ArrowRight size={17}/></button></div>:<div className="hrow">
      <button className="action" aria-pressed={p.light} onClick={()=>update({light:!p.light})}>Jasny motyw</button>
      <button className="action" aria-pressed={p.large} onClick={()=>update({large:!p.large})}>Większy tekst</button>
    </div>}
  </section>
}
export function ForYou({bills}:{bills:Awaited<ReturnType<typeof news>>["bills"]}){
  const [p]=usePrefs();
  const items=bills.filter(b=>b.topics.some(t=>p.topics.includes(t))).slice(0,4);
  return <section className="stack"><h2 className="section-title">Dla Ciebie<Link href="/onboarding">Wybierz tematy</Link></h2>
    {items.length?<Rows items={items}/>:<div className="panel stack"><p>{p.topics.length?"Brak nowych projektów w wybranych tematach.":"Co chcesz śledzić na co dzień?"}</p><Topics/></div>}</section>
}
export function Notices(){
  const [p,update]=usePrefs();
  const user=useAuthUser();
  const [kind,choose]=useState("");
  const all=user!==undefined&&p.owner===(user?.id??"guest")?p.notices.filter(n=>p.alerts.includes(n.kind)):[];
  const items=all.filter(n=>!kind||n.kind===kind);
  useEffect(()=>{if(p.unread && user!==undefined && p.owner===(user?.id??"guest"))update({unread:0})},[user,p.owner,p.unread,update]);
  return <div className="stack">
    <select value={kind} aria-label="Kategoria powiadomień" className="field" onChange={e=>choose(e.target.value)}>
      <option value="">Wszystkie ({all.length})</option>
      {p.alerts.map(k=><option key={k} value={k}>{alertNames[k]} ({all.filter(n=>n.kind===k).length})</option>)}
    </select>
    {items.length?<Rows items={items.map(n=>({...n,subtitle:n.date+" · "+alertNames[n.kind]+(n.subtitle?" · "+n.subtitle:"")}))}/>:kind?<p className="muted">Brak wiadomości w tej kategorii.</p>:<p className="muted">Nie masz jeszcze powiadomień. Wybierz tematy i obserwuj projekty, aby otrzymywać aktualizacje.</p>}
    <Link href="/wiecej#ustawienia" className="link">Zarządzaj powiadomieniami</Link>
  </div>
}
