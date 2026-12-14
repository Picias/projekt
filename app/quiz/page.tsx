import Link from "next/link";
import {news} from "@/lib/feed";
import {Quiz} from "@/components/quiz";
import {Retry} from "@/components/actions";
export default async function Page(){
 const n=await news();
 const pool=n.results.filter(v=>v.kind==="Całość ustawy"&&v.date&&v.date<=n.today&&v.yes+v.no+v.abstain>=230&&v.yes+v.no+v.abstain<=460);
 const current=pool.filter(v=>v.date>=n.from);
 const rows=(current.length?current:pool).slice(0,5);
 const cards=rows.map((v,i)=>{
  const choices=["Za","Przeciw","Po równo"];
  const most=v.yes===v.no?2:v.yes>v.no?0:1;
  const total=v.yes+v.no+v.abstain;
  const correct=(v.yes+i)%3;
  const values=[v.abstain+1,v.abstain+3].map(x=>x<=total?x:x-5);
  values.splice(correct,0,v.abstain);
  return {title:v.title+" · "+v.date,href:v.href,
   question:i%2?"Ile osób wstrzymało się od głosu?":"Których głosów oddano więcej?",
   options:i%2?values.map(String):choices,correct:i%2?correct:most,
   explain:"Za "+v.yes+" · przeciw "+v.no+" · wstrzymało się "+v.abstain+"."};
 });
 return <div className="page"><Link href="/tydzien" className="link">← Sejm w 60 sekund</Link>
  <h1>Quiz tygodnia</h1>
  {cards.length?<><p className="muted">{current.length?"Projekty z ostatnich siedmiu dni.":"Runda archiwalna. Brak nowych głosowań nad całością ustawy w tygodniowym zestawie."} Sprawdź, jak głosował Sejm. Po każdej odpowiedzi zobaczysz liczby i źródło.</p>
    <Quiz key={cards.map(c=>c.href).join()} cards={cards}/></>:n.failed?<Retry/>:<Link className="panel" href="/glosowania">Brak spraw do quizu. Przejrzyj głosowania →</Link>}
 </div>
}
