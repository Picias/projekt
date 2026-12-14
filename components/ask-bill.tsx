"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useAuthUser} from "@/lib/use-auth-user";
import {useState} from "react";
import {sections,modes,type Evidence,type Mode} from "@/lib/evidence";

const labels={zasady:"Przed i po",argumenty:"Argumenty",wersje:"Zmiany w pracach",pytanie:"Zadaj pytanie"};
type Excerpt=Pick<Evidence,"number"|"page"|"quote"|"url">;
type Result={items?:Evidence[];excerpts?:Excerpt[];unchanged?:Excerpt;truncated?:boolean;error?:string;question?:string};
export function AskBill({num,reports}:{num:string;reports:string[]}){
  const user=useAuthUser();
  const path=usePathname();
  const [first,from]=useState(0);
  const [last,to]=useState(reports.length-1);
  const pair=[reports[first],reports[last]];
  const [mode,choose]=useState<Mode>("zasady");
  const [question,type]=useState("");
  const [answers,save]=useState<Record<string,Result>>({});
  const [busy,wait]=useState(false);
  const answerKey=mode==="wersje"?pair.join("/"):mode;
  const answer=answers[answerKey];
  async function ask(e:React.FormEvent){
    e.preventDefault();
    if(busy)return;
    wait(true);
    try{
      const data=await fetch("/api/analiza",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({num,mode,pair:mode==="wersje"?pair:undefined,question:mode==="pytanie"?question:""})});
      const result=await data.json();
      save(prev=>({...prev,[answerKey]:{...result,question}}));
    }catch{save(prev=>({...prev,[answerKey]:{error:"Sprawdź połączenie i spróbuj ponownie."}}))}
    finally{wait(false)}
  }
  return <section id="analiza" className="panel stack">
    <p className="overline">Analiza dokumentów · AI</p><h2>Zapytaj o ustawę</h2>
    <div className="tabs">{(Object.keys(labels) as Mode[]).map(k=><button key={k} className="action" disabled={busy} aria-pressed={mode===k} onClick={()=>choose(k)}>{labels[k]}</button>)}</div>
    {mode==="wersje"&&reports.length<2?<p className="muted">Nie znaleźliśmy jeszcze sprawozdania komisji z numerem druku.</p>:<form className="stack" onSubmit={ask}>
      {mode==="wersje"&&<div className="two">
        <label className="stack">Wcześniejszy druk
          <select className="field" disabled={busy} value={first} onChange={e=>from(Number(e.target.value))}>
            {reports.map((r,i)=><option key={r} value={i} disabled={i>=last}>{r}{i===0?" · projekt":""}</option>)}
          </select>
          <a className="link" href={"/api/druk/"+pair[0]} target="_blank" rel="noreferrer">Otwórz druk {pair[0]} ↗</a>
        </label>
        <label className="stack">Późniejszy druk
          <select className="field" disabled={busy} value={last} onChange={e=>to(Number(e.target.value))}>
            {reports.map((r,i)=><option key={r} value={i} disabled={i<=first}>{r}</option>)}
          </select>
          <a className="link" href={"/api/druk/"+pair[1]} target="_blank" rel="noreferrer">Otwórz druk {pair[1]} ↗</a>
        </label>
      </div>}
      {mode==="pytanie"&&<div className="hrow">{["Kogo dotyczy projekt?","Jakie są wyjątki?","Od kiedy mają obowiązywać zmiany?"].map(q=>
        <button type="button" className="action" key={q} disabled={busy} onClick={()=>type(q)}>{q}</button>)}</div>}
      {mode==="pytanie"&&<textarea disabled={busy} required maxLength={300} aria-label="Pytanie o druk" className="field" placeholder="Kogo dotyczą wyjątki?" value={question} onChange={e=>type(e.target.value)}/>}
      <p className="muted">{mode==="wersje"?"Porównanie druków "+pair.join(" i ")+".":"Podstawą jest druk nr "+num+"."} Analiza po zalogowaniu. Pytanie i treść dokumentu trafią do OpenAI. Pomiń dane osobowe.</p>
      {user===null?<Link className="primary" href={"/login?next="+encodeURIComponent(path+"#analiza")}>Zaloguj się do analizy</Link>:<button className="action primary" disabled={busy||mode==="pytanie"&&!question.trim()}>{busy?"Sprawdzam źródła…":mode==="pytanie"?"Zapytaj":"Przeanalizuj dokumenty"}</button>}
    </form>}
    <div aria-live="polite" className="stack">{!busy&&answer&&(answer.error?<p>{answer.error}</p>:<>
      {mode==="pytanie"&&<b>{answer.question}</b>}
      {answer.truncated&&<p className="muted">Długi dokument. Analiza obejmuje tylko początkowe strony.</p>}
      {answer.unchanged?<article className="stack">
        <b>Komisja wnosi o przyjęcie projektu bez poprawek</b>
        <blockquote>„{answer.unchanged.quote}”</blockquote>
        <a className="link" href={answer.unchanged.url} target="_blank" rel="noreferrer">Druk {answer.unchanged.number} · strona {answer.unchanged.page} ↗</a>
      </article>:<div className={mode==="pytanie"?"stack":"two"}>{modes[mode].map(s=>{
        const entries=answer.items?.filter(i=>i.section===s);
        return <article key={s} className="stack"><b>{sections[s as keyof typeof sections]}</b>
          {entries?.length?entries.map((i,n)=><div className="stack" key={n}>{mode!=="argumenty"&&<p>{i.text}</p>}<blockquote className={mode==="argumenty"?"":"muted"}>„{i.quote}”</blockquote><a className="link" href={i.url} target="_blank" rel="noreferrer">Druk {i.number} · strona {i.page} ↗</a></div>):<p className="muted">Brak potwierdzenia w przeanalizowanym tekście.</p>}
        </article>})}</div>}
      {!!answer.excerpts?.length&&<div className="stack">
        <b>Fragmenty zawierające słowa z pytania</b>
        <p>Nie udało się potwierdzić odpowiedzi AI. Te fragmenty wyszukaliśmy w dokumencie po słowach kluczowych.</p>
        {answer.excerpts.map((p,i)=><div className="dossier" key={i}><blockquote>„{p.quote}”</blockquote><a className="link" href={p.url} target="_blank" rel="noreferrer">Druk {p.number} · strona {p.page} ↗</a></div>)}
      </div>}
      {!!answer.items?.length&&<small>Sprawdzamy obecność cytatu na stronie. Interpretacja modelu może być błędna.</small>}
    </>)}</div>
  </section>
}
