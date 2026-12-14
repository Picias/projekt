"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {Bookmark, BookmarkCheck, Volume2, Square, RotateCw, ArrowUpRight} from "lucide-react";
import {useRouter} from "next/navigation";
import {usePrefs,type Item} from "@/lib/preferences";
export function Save({item}:{item:Item}){
  const [prefs,update]=usePrefs();
  const active=prefs.saved.some(s=>s.href===item.href);
  return <button className="action" aria-pressed={active} onClick={()=>update({saved:active?prefs.saved.filter(s=>s.href!==item.href):[item,...prefs.saved]})}>{active?<BookmarkCheck size={17}/>:<Bookmark size={17}/>}{active?"Zapisano":"Na później"}</button>
}
export function Listen({text}:{text:string}){
  const [busy,set]=useState(false);
  const [error,warn]=useState(false);
  useEffect(()=>()=>{window.speechSynthesis?.cancel()},[]);
  function play(){
    if(!window.speechSynthesis){warn(true);return}
    speechSynthesis.cancel();
    if(busy){set(false);return}
    const msg=new SpeechSynthesisUtterance(text.replaceAll("**","").replaceAll("•"," "));
    msg.lang="pl-PL";msg.rate=1;msg.onend=()=>set(false);msg.onerror=(e)=>{set(false);if(e.error!=="interrupted"&&e.error!=="canceled")warn(true)};
    speechSynthesis.speak(msg);set(true);
  }
  return <button className="action" disabled={error} onClick={play}>{busy?<Square size={16}/>:<Volume2 size={17}/>}{error?"Odczyt niedostępny":busy?"Zatrzymaj":"Odsłuchaj"}</button>
}
export function Retry({children="Nie udało się teraz pobrać danych."}:{children?:React.ReactNode}){
  const router=useRouter();
  return <div className="panel stack"><p className="muted">{children}</p><button className="action" onClick={()=>router.refresh()}><RotateCw size={16}/>Spróbuj ponownie</button></div>
}
export function Rows({items}:{items:Item[]}){
  return <div className="rows">{items.map((item,i)=><Link key={item.href+i} href={item.href}><div>{item.subtitle&&<small>{item.subtitle}</small>}<strong>{item.title}</strong></div><ArrowUpRight size={17}/></Link>)}</div>
}
export function Saved(){
  const [p]=usePrefs();
  return p.saved.length ? <div className="stack">{p.saved.map(s=><div key={s.href} className="panel stack"><Rows items={[s]}/><Save item={s}/></div>)}</div>:<p className="panel muted">Wybierz „Na później” przy ustawie, głosowaniu lub wystąpieniu. Zapisane pozycje znajdziesz na tym urządzeniu.</p>
}
