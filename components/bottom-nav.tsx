"use client";

import {useEffect,useRef} from "react";
import Image from "next/image";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {House, ScrollText, Users, Landmark, CircleUserRound, Search, Bell, Vote, Compass, BookOpen, Bookmark, Columns2, Sun, Moon, Clock3} from "lucide-react";
import {usePrefs} from "@/lib/preferences";

const nav = [
  ["/","Start",House], ["/ustawy","Ustawy",ScrollText], ["/poslowie","Posłowie",Users],
  ["/obrady","Sejm",Landmark], ["/wiecej","Mój Sejm",CircleUserRound]
] as const;
const tools = [
  ["/tydzien","Sejm w 60 sekund",Clock3], ["/glosowania","Głosowania",Vote],
  ["/porownaj","Porównaj posłów",Columns2], ["/kompas","Mój kompas",Compass],
  ["/zapisane","Na później",Bookmark], ["/przewodnik","Przewodnik",BookOpen]
] as const;
export default function Navigation() {
  const path=usePathname();
  const [prefs,update]=usePrefs();
  const input=useRef<HTMLInputElement>(null);
  useEffect(()=>{
    function shortcut(e:KeyboardEvent){
      if(e.key!=="/" || e.ctrlKey || e.metaKey || e.altKey || !(e.target instanceof HTMLElement)
        || e.target.closest("input,textarea,select,[contenteditable]") || !input.current?.offsetWidth) return;
      e.preventDefault();
      input.current.focus();
    }
    window.addEventListener("keydown",shortcut);
    return ()=>window.removeEventListener("keydown",shortcut);
  },[]);
  if (path=== "/login") return null;
  const items = (entries:typeof nav|typeof tools)=>entries.map(([url,label,Icon])=>{
    const parent=(url==="/obrady" && /^\/(glosowania|komisje|kluby|wystapienia|senat|interpelacje|obietnice)/.test(path)) ||
      (url==="/wiecej" && /^\/(zapisane|kompas|onboarding|powiadomienia|ustawienia|profil|porownaj)/.test(path));
    const active=path===url || (url!=="/" && path.startsWith(url+"/"));
    return <Link key={url} href={url} data-parent={parent||undefined} aria-current={active?"page":undefined}><Icon size={21} strokeWidth={active?2.45:1.75}/>{label}</Link>
  });
  const logo=<Link href="/" className="brand"><Image src="/logo.png" width={108} height={72} alt="SejmON" priority unoptimized /></Link>;
  return <>
    <nav className="rail" aria-label="Główna nawigacja">
      {logo}<div className="dest">{items(nav)}</div>
      <div className="shortcuts"><span className="overline">Na skróty</span>{items(tools)}</div>
    </nav>
    <div className="mast">
      {logo}
      <Link href="/szukaj" aria-label="Wyszukaj" className="circle mobile-search"><Search size={20}/></Link>
      <form role="search" className="find" action="/szukaj" key={path}>
        <button type="submit" aria-label="Szukaj"><Search size={20}/></button>
        <input ref={input} name="q" maxLength={90} type="search" aria-label="Szukaj w SejmON" placeholder="Znajdź ustawę, posła lub głosowanie"/>
        <kbd>/</kbd>
      </form>
      <button className="circle" aria-label={prefs.light?"Włącz ciemny motyw":"Włącz jasny motyw"} onClick={()=>update({light:!prefs.light})}>{prefs.light?<Moon size={20}/>:<Sun size={20}/>}</button>
      <Link href="/powiadomienia" className="circle relative" aria-label="Powiadomienia"><Bell size={20}/>{prefs.unread>0&&<b className="dot"/>}</Link>
      <Link href="/wiecej" className="circle" aria-label="Moje konto"><CircleUserRound size={23}/></Link>
    </div>
  </>;
}

export function SejmTabs() {
  const path=usePathname();
  return <nav className="tabs" aria-label="Działy Sejmu">{[["obrady","Obrady"],["glosowania","Głosowania"],["kluby","Kluby"],["komisje","Komisje"],["wystapienia","Wystąpienia"],["senat","Senat"],["obietnice","Obietnice"]].map(([url,name])=><Link aria-current={path.startsWith("/"+url)?"page":undefined} key={url} href={"/"+url}>{name}</Link>)}</nav>
}
