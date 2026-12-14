import {getBrief,checkedSummary} from "@/lib/briefs";
import {completeBallots} from "@/lib/compass";
import {Suspense} from "react";
import {getProcess} from "@/lib/process";
import {isBill,publicDescription,topicName} from "@/lib/documents";
import {extractDrukNumbers} from "@/lib/glosowania";
import Link from "next/link";
import {QuickCompass} from "@/components/quick-compass";
import {supabaseAdmin as db} from "@/lib/supabase-admin";
import {fetchGlosyZProfilami} from "@/lib/glosowania-db";
import {voteKind} from "@/lib/civic";

import {shortenTitle} from "@/lib/ustawa";
import {detectImpactAreas} from "@/lib/impact";
import type {Glosowanie} from "@/lib/glosowania";
import {Compass} from "@/components/compass";
import {myVotes} from "@/lib/my-votes";
import {Rows,Retry} from "@/components/actions";
async function Exercise(){
  const {data,error}=await db.from("glosowania").select("*").order("data_glosowania",{ascending:false,nullsFirst:false}).limit(150);
  if(error)return <Retry/>;
  const finals=((data??[]) as Glosowanie[]).filter(v=>v.ustawa_id&&voteKind(v)==="Całość ustawy");
  const sample=finals.filter(v=>finals.filter(other=>other.ustawa_id===v.ustawa_id).length===1).slice(0,8);
  if(!sample.length)return <QuickCompass questions={[]}/>;
  const laws=await db.from("ustawy").select("id,numer_druku,tytul_oficjalny,tagi,ai_w_skrocie").in("id",sample.map(v=>v.ustawa_id));
  if(laws.error)return <Retry/>;
  const questions=await Promise.all(sample.map(async v=>{
    const law=laws.data.find(l=>l.id===v.ustawa_id);
    if(!law||!isBill(law.tytul_oficjalny))return null;
    const numbers=extractDrukNumbers(v.tytul);
    if(numbers.length&&!numbers.includes(law.numer_druku))return null;
    const brief=getBrief(law);
    const [list,process]=await Promise.all([fetchGlosyZProfilami(v.id),brief?null:getProcess(law.numer_druku)]);
    const ballots=list.map(g=>({id:g.posel_id,name:g.imie_nazwisko,club:g.klub,vote:g.glos}));
    if(!completeBallots(v,ballots))return null;
    const description=publicDescription(process?.description);
    return {title:brief?.title||topicName(law.tytul_oficjalny),bill:"/ustawy/"+law.id,description:brief?.summary||shortenTitle(description||checkedSummary(law).ai_w_skrocie||"",480),
      origin:brief?"Skrót SejmON":description?"Opis Sejmu":"Skrót AI",date:v.data_glosowania?.slice(0,10),num:law.numer_druku,
      topics:detectImpactAreas(checkedSummary(law)).map(t=>t.label),href:"/glosowania/"+v.sitting+"/"+v.numer_glosowania,ballots};
  }));
  return <QuickCompass questions={questions.filter(q=>q!==null)}/>;
}
export default async function Page(){
 const result=await myVotes().catch(()=>undefined);
 return <div className="page"><p className="overline">Mój Sejm</p><h1>Twój kompas</h1>
 <p className="muted">Sprawdź, jak często Twoje odpowiedzi „za” i „przeciw” zgadzają się z głosami posłów. Pokazujemy wielkość próby przy każdym wyniku. Mała próba nie opisuje całokształtu poglądów.</p>
 <Link className="link" href="/przewodnik#kompas">Jak liczymy zgodność?</Link>
 <Link className="feature stack" href="/poglady"><span className="overline">20 pytań · 5 obszarów</span><h2>Poznaj swoje poglądy →</h2><p>Rozważ konkretne dylematy i zobacz, którym wartościom dajesz pierwszeństwo.</p></Link>
 <Suspense fallback={<p role="status">Przygotowuję głosowania i opisy projektów…</p>}><Exercise/></Suspense>
 {result===undefined?<Retry/>:!result?<Link className="primary" href="/login?next=/kompas">Zaloguj się, by porównać odpowiedzi z sond</Link>:<>
 <h2>Zgodność głosów</h2><Compass cases={result.cases}/><Link className="link" href="/ustawy">Weź udział w kolejnej sondzie →</Link>
 <h2>Moje odpowiedzi ({result.history.length})</h2>{result.history.length?<Rows items={result.history.map(r=>({href:r.href,title:r.title,subtitle:(r.mine==="WSTRZYMAL_SIE"?"Nie mam zdania":r.mine)+" · "+String(r.date).slice(0,10)}))}/>:<p>Nie masz jeszcze zapisanych odpowiedzi.</p>}</>}
 </div>
}
