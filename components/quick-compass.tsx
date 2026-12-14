"use client";
import {useState} from "react";
import Link from "next/link";
import {Compass} from "./compass";
import type {Comparison} from "@/lib/compass";

export type Exercise=Omit<Comparison,"mine">&{bill:string;description:string;origin:string;num:string;date?:string};
export function QuickCompass({questions}:{questions:Exercise[]}){
  const [choices,set]=useState<Record<string,string>>({});
  const [index,show]=useState(0);
  const [reveal,showResult]=useState(false);
  const question=questions[index];
  const answered=questions.flatMap(q=>choices[q.href]?[{...q,mine:choices[q.href]}]:[]);
  if(!questions.length)return <p className="muted">Brak jednoznacznie powiązanych projektów z dostępnymi głosami imiennymi w ostatniej próbie. <Link className="link" href="/glosowania">Przejrzyj głosowania →</Link></p>;
  function choose(vote:string){
    set({...choices,[question.href]:vote});
    if(vote)showResult(true);else show(index+1);
  }
  return <section className="stack">
    <p className="overline">Szybki kompas</p><h2>Gdybyś był posłem</h2>
    <p className="muted">Jak zagłosujesz nad tymi projektami? Wybraliśmy ostatnie rozpoznane głosowania nad całością ustawy z zapisanymi głosami imiennymi. Odpowiedzi zostają tylko na tej stronie. Nie trafiają do sond ani na konto.</p>
    {question?<article className="panel stack">
      <span className="overline">Projekt {index+1} z {questions.length}</span>
      <div className="meter"><span style={{width:100*(index+1)/questions.length+"%"}}/></div>
      <h3 className="text-xl font-semibold">{question.title}</h3>
      <small>Druk {question.num} · {question.date}</small>
      {question.description?<p>{question.origin} · {question.description}</p>:<p>Opis nie jest dostępny. Przed decyzją sprawdź tekst druku.</p>}
      <p className="muted">Opis dotyczy pierwotnego projektu. Głosowana wersja mogła zawierać poprawki.</p>
      <Link href={question.bill} target="_blank" className="link">Przeczytaj projekt i historię prac ↗</Link>
      {reveal?<div className="dossier" role="status">
        <b>Twój głos · {choices[question.href]}</b>
        <p>Wśród zapisanych głosów · {question.ballots.filter(b=>b.vote==="ZA").length} za · {question.ballots.filter(b=>b.vote==="PRZECIW").length} przeciw · {question.ballots.filter(b=>b.vote==="WSTRZYMAL_SIE").length} wstrzymujących się</p>
        <Link href={question.href} className="link" target="_blank">Wynik, głosy klubów i symulacja ↗</Link>
        <button className="primary" onClick={()=>{showResult(false);show(index+1)}}>{index===questions.length-1?"Zobacz zgodność":"Kolejny projekt"} →</button>
        <button className="link" onClick={()=>showResult(false)}>Zmień głos</button>
      </div>:<>
      <div className="hrow">{[["ZA","Za"],["PRZECIW","Przeciw"],["","Pomiń"]].map(([value,label])=>
        <button className="action" key={label} aria-pressed={choices[question.href]===value} onClick={()=>choose(value)}>{label}</button>)}</div>
      <div className="hrow justify-between">
        {index>0&&<button className="link" onClick={()=>show(index-1)}>← Wstecz</button>}
        {answered.length>0&&<button className="link" onClick={()=>show(questions.length)}>Wyniki ({answered.length}) →</button>}
      </div></>}
    </article>:<>
      <div className="hrow"><button className="action" onClick={()=>show(0)}>Zmień odpowiedzi</button>
      <button className="action" onClick={()=>{set({});show(0)}}>Wyczyść i zacznij od nowa</button></div>
      {answered.length?<Compass cases={answered}/>:<p>Wybierz przynajmniej raz „Za” lub „Przeciw”.</p>}
    </>}
  </section>
}
