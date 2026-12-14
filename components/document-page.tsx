import Link from "next/link";
import {catalog} from "@/lib/catalog";
import {documentKind,isBill,sameProject} from "@/lib/documents";
import {fetchSejmJson,SEJM_API_BASE,SEJM_TERM} from "@/lib/sejm-api";
import {formatUstawaDate,type Ustawa} from "@/lib/ustawa";
import {Save} from "./actions";
import BackButton from "./back-button";

export async function DocumentPage({item}:{item:Ustawa}){
 const num=encodeURIComponent(item.numer_druku);
 const source=SEJM_API_BASE+"/sejm/term"+SEJM_TERM+"/prints/"+num;
 const [info,all]=await Promise.all([fetchSejmJson<{processPrint?:string[]}>(source,{timeoutMs:4000,revalidate:3600}),catalog().catch(()=>[])]);
 const related=new Set((info?.processPrint??[]).map(String));
 const bills=all.filter(b=>isBill(b.tytul_oficjalny));
 const linked=bills.filter(b=>related.has(b.numer_druku));
 const candidates=bills.filter(b=>!related.has(b.numer_druku)&&sameProject(b.tytul_oficjalny,item.tytul_oficjalny));
 return <div className="page"><BackButton/>
  <p className="overline">{documentKind(item.tytul_oficjalny)} · druk {item.numer_druku} · {formatUstawaDate(item.data_wplywu)}</p>
  <h1 className="story-title">{item.tytul_oficjalny}</h1>
  <p className="muted">Ten druk dokumentuje prace parlamentarne. Etapy i sondy znajdziesz na kartach projektów ustaw.</p>
  <div className="hrow"><a className="primary" href={"/api/druk/"+num} target="_blank" rel="noreferrer">Otwórz druk ↗</a><a href={source} className="link">Metryka Sejmu ↗</a><Save item={{title:item.tytul_oficjalny,href:"/ustawy/"+item.id}}/></div>
  <h2>Powiązane projekty</h2>
  {!linked.length&&<p>Brak potwierdzonych powiązań w dostępnych danych.</p>}
  {linked.map(b=><Link className="panel link" key={b.id} href={"/ustawy/"+b.id}>Druk {b.numer_druku} · {b.tytul_oficjalny} →</Link>)}
  {!!candidates.length&&<><h2>Podobne tytuły</h2><p className="muted">Dopasowanie tekstowe. Sprawdź związek w dokumencie.</p>{candidates.map(b=><Link key={b.id} className="link" href={"/ustawy/"+b.id}>Druk {b.numer_druku} · {b.tytul_oficjalny} →</Link>)}</>}
  <Link className="link" href="/szukaj">Szukaj w drukach →</Link>
 </div>
}
