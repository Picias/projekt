import Link from "next/link";
import {SejmTabs} from "@/components/bottom-nav";
import {Rows,Retry} from "@/components/actions";
import {sejm} from "@/lib/groups";
import {fetchSejmJsonList} from "@/lib/sejm-api";
import {resolveVotingOutcome,type VotingDetails} from "@/lib/sejm-voting";
import {formatDataGlosowania} from "@/lib/glosowania";

type Params=Promise<{q?:string;od?:string;do?:string;strona?:string}>;
function validDate(value?:string){
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))return "";
  return Number.isFinite(Date.parse(value))&&new Date(value).toISOString().startsWith(value)?value:"";
}

export default async function Archive({searchParams}:{searchParams:Params}){
  const params=await searchParams;
  const q=typeof params.q==="string"?params.q.trim().slice(0,100):"";
  const from=validDate(params.od),to=validDate(params.do);
  const page=Math.min(10000,Math.max(1,Math.floor(Number(params.strona)||1)));
  const invalid=!!(from&&to&&to<from);
  const size=25, offset=(page-1)*size;
  const search=new URLSearchParams({limit:String(size+1)});
  if(offset)search.set("offset",String(offset));
  if(from)search.set("dateFrom",from);
  if(to)search.set("dateTo",to);
  if(q)search.set("title",q);
  const result=invalid?null:await fetchSejmJsonList<VotingDetails>(sejm+"/votings/search?"+search,{revalidate:300});
  const votes=result?.items??[];
  const items=votes.slice(0,size).filter(v=>v.sitting&&v.votingNumber).map(v=>{
    const verdict=v.kind==="ON_LIST"||v.votingOptions?.length?"Lista":resolveVotingOutcome(v).label;
    return {href:"/glosowania/"+v.sitting+"/"+v.votingNumber,
      title:[v.topic,v.title].filter(Boolean).join(" · ")||"Głosowanie",
      subtitle:formatDataGlosowania(v.date)+" · nr "+v.sitting+"/"+v.votingNumber+" · "+verdict};
  });
  const href=(n:number)=>"/glosowania/archiwum?"+new URLSearchParams({q,od:from,do:to,strona:String(n)})+"#wyniki";
  return <div className="page"><SejmTabs/><h1>Archiwum głosowań</h1>
    <Link className="link" href="/glosowania">← Wybierz posiedzenie</Link>
    <form className="panel stack">
      <label className="stack">Tytuł głosowania w X kadencji<input className="field" placeholder="Np. energii elektrycznej" name="q" maxLength={100} defaultValue={q}/></label>
      <div className="two">
        <label className="stack">Od<input className="field" type="date" name="od" defaultValue={from}/></label>
        <label className="stack">Do<input className="field" type="date" name="do" defaultValue={to}/></label>
      </div>
      <div className="hrow"><button className="primary">Szukaj w archiwum</button>
      <Link href="/glosowania/archiwum" className="link">Wyczyść</Link></div>
    </form>
    <h2 id="wyniki">Wyniki z API Sejmu</h2>
    {invalid?<p role="alert">Data końcowa nie może być wcześniejsza od początkowej.</p>:
      result?.failed?<Retry/>:items.length?<Rows items={items}/>:<p>Brak wyników w tym zakresie.</p>}
    {!invalid&&!result?.failed&&<nav className="hrow" aria-label="Strony wyników">
      {page>1&&<Link className="action" href={href(page-1)}>Wstecz</Link>}
      Strona {page}
      {votes.length>size&&<Link className="action" href={href(page+1)}>Dalej</Link>}
    </nav>}
  </div>
}
