import {Reading,ReadingSwitch} from "@/components/reading";
import Link from "next/link";
import {Suspense} from "react";
import {Clock3, Compass, Vote, CalendarCheck} from "lucide-react";
import DecyzjaDniaCard,{DecyzjaDniaSkeleton} from "@/components/decyzja-dnia";
import {SessionStrip} from "@/components/side-panel";
import HotUstawy from "@/components/hot-ustawy";
import JakPowstajeUstawa from "@/components/jak-powstaje-ustawa";
import {LatestVote} from "@/components/latest-vote";
import {ForYou,DistrictSummary} from "@/components/personal";
import {following,news} from "@/lib/feed";
import {Rows,Retry} from "@/components/actions";
import {dayInWarsaw} from "@/lib/civic";

export const dynamic="force-dynamic";
async function Headlines(){
  const feed=await news();
  return <><section className="stack"><h2 className="section-title">Co się zmieniło?<Link href="/tydzien">Ostatnie 7 dni</Link></h2>
    {feed.failed&&<Retry/>}
    {feed.highlights[0]?.date<feed.from&&<p className="muted">Ostatni wpis w tej kopii · {feed.highlights[0].date}. <Link className="link" href="/obrady">Zobacz plan obrad →</Link></p>}
    <Reading brief={<Rows items={feed.highlights.slice(0,4)}/>} detail={<Rows items={feed.highlights.slice(0,8).map(i=>({...i,title:"official" in i?i.official:i.title}))}/>}/></section>
    <ForYou bills={feed.bills} /></>;
}
async function Watched(){
  const watched=await following().catch(()=>null);
  if (!watched?.activity.length) return null;
  return <section className="stack"><h2 className="section-title">Obserwowani posłowie<Link href="/wiecej">Mój Sejm</Link></h2>
    <Rows items={watched.activity.slice(0,3)}/></section>
}
export default function Home(){
  return <div className="page">
    <header className="home-heading"><p className="overline">{new Date(dayInWarsaw()+"T12:00Z").toLocaleDateString("pl-PL",{weekday:"long",day:"numeric",month:"long"})}</p><h1>Co słychać w Sejmie?</h1></header>
    <ReadingSwitch/>
    <div className="mobile-context"><Suspense fallback={<div className="panel h-20 animate-pulse"/>}><SessionStrip/></Suspense></div>
    <Suspense fallback={<DecyzjaDniaSkeleton/>}><DecyzjaDniaCard/></Suspense>
    <nav aria-label="Najważniejsze funkcje" className="tiles home-tools"><Link className="action" href="/tydzien"><Clock3/>Sejm w 60 sekund</Link><Link className="action" href="/glosowania"><Vote/>Głosowania</Link><Link className="action" href="/kompas"><Compass/>Mój kompas</Link><Link className="action" href="/terminy"><CalendarCheck/>Nowe przepisy</Link></nav>
    <div className="mobile-context"><Suspense><LatestVote/></Suspense></div>
    <section className="stack"><h2 className="section-title">Sprawdź się<Link href="/quiz">Quiz tygodnia →</Link></h2>
      <div className="two"><Link className="panel stack" href="/poglady"><span className="overline">20 dylematów</span><strong>Poznaj swoje poglądy →</strong></Link>
      <Link className="panel stack" href="/kompas"><span className="overline">Prawdziwe głosowania</span><strong>Gdybyś był posłem →</strong></Link></div>
      <div className="hrow"><Link className="link" href="/porownaj">Porównaj posłów →</Link><Link className="link" href="/obietnice">Sprawdź obietnice →</Link><Link className="link" href="/wystapienia">Wystąpienia →</Link></div>
    </section>
    <DistrictSummary/>
    <Suspense fallback={<div className="panel h-44 animate-pulse"/>}><Headlines/></Suspense>
    <Suspense fallback={null}><Watched/></Suspense>
    <div className="mobile-context"><Suspense><HotUstawy/></Suspense></div>
    <section className="stack"><h2 className="section-title">Poznaj Sejm<Link href="/przewodnik">Słownik i źródła</Link></h2><JakPowstajeUstawa/></section>
  </div>
}
