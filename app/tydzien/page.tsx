import Link from "next/link";
import {SessionStrip} from "@/components/side-panel";
import {news, following} from "@/lib/feed";
import {Rows,Retry} from "@/components/actions";
import {Briefing} from "@/components/briefing";
import {formatUstawaDate} from "@/lib/ustawa";
export const dynamic="force-dynamic";
export default async function Page(){
  const [n,w]=await Promise.all([news(),following().catch(()=>null)]);
  const watched=w?.activity.filter(a=>a.date>=n.from)??[];
  const items=n.highlights.filter(i=>i.date>=n.from&&i.date<=n.today);
  const slides=[{title:"Ostatnie siedem dni",body:"Nowe projekty: "+(n.newCount??"brak danych")+". Głosowania powiązane z drukami: "+(n.voteCount??"brak danych")+".",href:"/glosowania"},...items.slice(0,4).map(i=>({title:i.title,body:i.subtitle,href:i.href})),...watched.slice(0,2).map(i=>({title:i.title,body:i.subtitle,href:i.href}))];
  return <div className="page"><h1>Sejm w 60 sekund</h1><p className="muted">{formatUstawaDate(n.from)} – {formatUstawaDate(n.today)} · dane zarejestrowane w SejmON</p>
  {n.failed?<Retry/>:slides.length>1?<Briefing slides={slides}/>:<section className="panel stack">
    <h2>Brak nowych spraw w zapisanych danych</h2>
    <p className="muted">Ostatnia dostępna sprawa · {n.highlights[0]?.date||"brak daty"}. Brak wpisów nie przesądza o tym, czy Sejm pracował.</p>
    <Link href="/glosowania" className="link">Przejrzyj ostatnie głosowania →</Link>
    <SessionStrip/>
  </section>}
  <Link href="/quiz" className="primary">Sprawdź się w quizie →</Link>
  {watched.length>0&&<><h2>Obserwowani posłowie</h2><Rows items={watched.slice(0,8)}/></>}
  {items.length>0&&<><h2>Najnowsze sprawy</h2><Rows items={items.slice(0,12)}/></>}</div>
}