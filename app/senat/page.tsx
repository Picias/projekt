import Link from "next/link";
import {formatUstawaDate,getStageLabel} from "@/lib/ustawa";
import {SejmTabs} from "@/components/bottom-nav";
import {supabaseAdmin} from "@/lib/supabase-admin";
import {Rows,Retry} from "@/components/actions";
import {plainTitle} from "@/lib/legislative-title";
export const dynamic="force-dynamic";
const steps=[
  ["senat","Senat"],["prezydent","U Prezydenta"],["podpisana","Podpisane"],
  ["weto","Weta"],["trybunał","Trybunał"],["opublikowana","Dziennik Ustaw"]
] as const;
export default async function Senate({searchParams}:{searchParams:Promise<{etap?:string}>}){
 const params=await searchParams;
 const [stage,label]=steps.find(([code])=>code===params.etap)??steps[0];
 const {data,error}=await supabaseAdmin.from("ustawy").select("id,numer_druku,tytul_oficjalny,etap_legislacyjny,data_wplywu").eq("etap_legislacyjny",stage).order("data_wplywu",{ascending:false,nullsFirst:false}).limit(60);
 return <div className="page"><SejmTabs/><h1>Senat i dalsze etapy</h1>
   <div className="feature stack"><h2>Co się dzieje po głosowaniu Sejmu?</h2><p>Przy zwykłej ustawie Senat może przyjąć tekst bez zmian, zaproponować poprawki albo odrzucić ustawę. Poprawki lub odrzucenie rozpatruje ponownie Sejm.</p><a className="link" href="https://www.senat.gov.pl/prace/">Prace Senatu ↗</a></div>
   <nav className="tabs" aria-label="Etap po głosowaniu Sejmu">
     {steps.map(([code,name])=><Link aria-current={code===stage?"page":undefined} key={code} href={"/senat?etap="+encodeURIComponent(code)}>{name}</Link>)}
   </nav>
   <h2>{label}</h2><p className="muted">Do 60 druków według daty wpływu do Sejmu. Filtr uwzględnia ostatni zapisany etap. Szczegóły dokumentu mogą być nowsze.</p>
   {error?<Retry/>:data?.length?<Rows items={data.map(l=>({href:"/ustawy/"+l.id,title:plainTitle(l.tytul_oficjalny),subtitle:"Druk "+l.numer_druku+" · "+getStageLabel(l.etap_legislacyjny)+" · wpływ "+formatUstawaDate(l.data_wplywu)}))}/>:<p className="muted">Brak projektów na tym etapie w bazie.</p>}
   <Link className="link" href={"/ustawy?etap="+encodeURIComponent(stage)}>Wszystkie druki z tego etapu →</Link>
   <Link className="link" href="/terminy">Sprawdź daty wejścia w życie →</Link>
 </div>
}
