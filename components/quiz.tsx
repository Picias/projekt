"use client";
import {useState} from "react";
import Link from "next/link";
export type QuizCard={title:string;question:string;options:string[];correct:number;explain:string;href:string};
export function Quiz({cards}:{cards:QuizCard[]}){
 const [answers,save]=useState<number[]>([]);
 const [i,go]=useState(0);
 const card=cards[i];
 const score=answers.filter((a,j)=>a===cards[j].correct).length;
 if(!card)return <div className="stack"><div className="feature stack"><span className="overline">Twój wynik</span><h2>{score} z {cards.length}</h2><button className="primary" onClick={()=>{go(0);save([])}}>Spróbuj ponownie</button></div>
  {cards.map((c,j)=><Link className="panel stack" href={c.href} key={c.href}><small>{answers[j]===c.correct?"Trafnie":"Do sprawdzenia"}</small><b>{c.title}</b><span>{c.explain} →</span></Link>)}</div>;
 const picked=answers[i];
 return <article className="panel stack" key={i}>
  <p className="overline">Pytanie {i+1} z {cards.length} · {score} pkt</p>
  <div className="meter"><span style={{width:100*(i+1)/cards.length+"%"}}/></div>
  <h2>{card.title}</h2><p>{card.question}</p>
  {card.options.map((o,n)=><button key={o} className="action choice-card" aria-pressed={picked===n} disabled={picked!=null} onClick={()=>save([...answers,n])}><span>{String.fromCharCode(65+n)}</span>{o}</button>)}
  {picked!=null&&<div role="status" className="dossier"><b>{picked===card.correct?"Dobra odpowiedź":"Poprawna odpowiedź · "+card.options[card.correct]}</b><p>{card.explain}</p><Link className="link" href={card.href} target="_blank">Sprawdź głosowanie ↗</Link><button className="primary" onClick={()=>go(i+1)}>{i+1===cards.length?"Podsumowanie":"Dalej"} →</button></div>}
 </article>
}
