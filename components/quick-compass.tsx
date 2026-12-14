"use client";
import {useState} from "react";
import Link from "next/link";
import {Compass} from "./compass";
import type {Comparison} from "@/lib/compass";

export type Exercise=Omit<Comparison,"mine">&{bill:string;description:string};
export function QuickCompass({questions}:{questions:Exercise[]}){
  const [choices,set]=useState<Record<string,string>>({});
  const [index,show]=useState(0);
  const question=questions[index];
  const answered=questions.flatMap(q=>choices[q.href]?[{...q,mine:choices[q.href]}]:[]);
  if(!questions.length)return <p className="muted">Na razie brakuje głosowań z listą imienną do szybkiego porównania.</p>;
  function choose(vote:string){
    set({...choices,[question.href]:vote});
    show(index+1);
  }
  return <section className="stack">
    <h2>Szybki kompas</h2>
    <p className="muted">Jak zagłosujesz nad tymi projektami? Wybraliśmy ostatnie rozpoznane głosowania nad całością ustawy z zapisanymi głosami imiennymi. Odpowiedzi zostają tylko na tej stronie. Nie trafiają do sond ani na konto.</p>
    {question?<article className="panel stack">
      <span className="overline">Projekt {index+1} z {questions.length}</span>
      <div className="meter"><span style={{width:100*(index+1)/questions.length+"%"}}/></div>
      <h3 className="text-xl font-semibold">{question.title}</h3>
      {question.description&&<p className="muted">Skrót AI pierwotnego projektu · {question.description}</p>}
      <Link href={question.bill} target="_blank" className="link">Przeczytaj projekt i historię prac ↗</Link>
      <div className="hrow">{[["ZA","Za"],["PRZECIW","Przeciw"],["","Pomiń"]].map(([value,label])=>
        <button className="action" key={label} aria-pressed={choices[question.href]===value} onClick={()=>choose(value)}>{label}</button>)}</div>
      <div className="hrow justify-between">
        {index>0&&<button className="link" onClick={()=>show(index-1)}>← Wstecz</button>}
        {answered.length>0&&<button className="link" onClick={()=>show(questions.length)}>Wyniki ({answered.length}) →</button>}
      </div>
    </article>:<>
      <div className="hrow"><button className="action" onClick={()=>show(0)}>Zmień odpowiedzi</button>
      <button className="action" onClick={()=>{set({});show(0)}}>Wyczyść i zacznij od nowa</button></div>
      {answered.length?<Compass cases={answered}/>:<p>Wybierz przynajmniej raz „Za” lub „Przeciw”.</p>}
    </>}
  </section>
}
