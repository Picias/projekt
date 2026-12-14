import {supabaseAdmin as db} from "@/lib/supabase-admin";
import {mapWithConcurrency} from "@/lib/sejm-api";
import {dayInWarsaw} from "@/lib/civic";
import {legislativeRecord,actUrl,groupByAct} from "@/lib/process";
import {plainTitle} from "@/lib/legislative-title";
import {formatUstawaDate} from "@/lib/ustawa";
import {Retry} from "@/components/actions";
import Link from "next/link";

export const dynamic="force-dynamic";
export default async function Dates({searchParams}:{searchParams:Promise<{month?:string}>}){
  const today=dayInWarsaw();
  const next=(await searchParams).month!=="now";
  const first=new Date(today.slice(0,7)+"-01T12:00Z");
  const start=next?new Date(first.setUTCMonth(first.getUTCMonth()+1)).toISOString().slice(0,10):today;
  const end=new Date(first.setUTCMonth(first.getUTCMonth()+1)).toISOString().slice(0,10);
  const known=await db.from("ustawy").select("id,numer_druku,tytul_oficjalny,data_wejscia,eli").gte("data_wejscia",start).lt("data_wejscia",end).order("data_wejscia").order("id");
  let list=known.data??[];
  let failed=false;
  const coverage=await db.from("ustawy").select("id",{count:"exact",head:true}).not("data_wejscia","is",null);
  const sampleMode=!!known.error||coverage.count===0||!!coverage.error;
  if(sampleMode){
    const sample=await db.from("ustawy").select("id,numer_druku,tytul_oficjalny").eq("etap_legislacyjny","opublikowana").order("data_wplywu",{ascending:false}).limit(12);
    const results=await mapWithConcurrency(sample.data??[],4,async l=>{
      const {eli,act}=await legislativeRecord(l.numer_druku);
      return {...l,eli,data_wejscia:act?.entryIntoForce??""};
    });
    failed=!!sample.error||!results.some(l=>l.data_wejscia);
    list=results.filter(l=>l.data_wejscia>=start&&l.data_wejscia<end).sort((a,b)=>a.data_wejscia.localeCompare(b.data_wejscia));
  }
  return <div className="page"><p className="overline">Nowe przepisy</p><h1>Co wchodzi w życie?</h1>
    <div className="tabs"><Link aria-current={!next?"page":undefined} href="/terminy?month=now">Do końca miesiąca</Link><Link href="/terminy" aria-current={next?"page":undefined}>Przyszły miesiąc</Link></div>
    <h2 className="capitalize">{new Date(start).toLocaleDateString("pl-PL",{month:"long",year:"numeric"})}</h2>
    <p className="muted">{sampleMode?"Podgląd obejmuje do 12 najnowszych projektów z odnotowanym ogłoszeniem.":"Widok obejmuje zsynchronizowane druki X kadencji z datą w ELI."} To główny termin dla aktu. Sprawdź wyjątki w tekście.</p>
    {failed?<Retry>Nie udało się potwierdzić terminów w źródle. Sprawdź Dziennik Ustaw.</Retry>:!list.length?<p className="panel">Brak potwierdzonych terminów w dostępnych danych.</p>:groupByAct(list).map(group=>{
      const l=group[0];
      return <article key={l.eli||l.id} className="panel stack">
      <time className="overline">{formatUstawaDate(l.data_wejscia)}</time>
      {group.length===1?<Link href={"/ustawy/"+l.id}><h2>{plainTitle(l.tytul_oficjalny)}</h2></Link>:<>
        <h2>Jedna ustawa z kilku projektów</h2>
        {group.map(row=><Link className="link" key={row.id} href={"/ustawy/"+row.id}>Druk {row.numer_druku} · {plainTitle(row.tytul_oficjalny)}</Link>)}
      </>}
      {l.eli&&<a href={actUrl(l.eli)} className="link">Dziennik Ustaw · {l.eli} ↗</a>}
    </article>})}
    <a className="link" href="https://eli.gov.pl/" target="_blank" rel="noreferrer">Sprawdź akty w ELI ↗</a>
  </div>
}
