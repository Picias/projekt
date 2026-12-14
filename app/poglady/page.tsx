"use client";
import {useState} from "react";
import Link from "next/link";
import {axes,dilemmas,valuesResult,type Answers} from "@/lib/values";

export default function Values(){
 const [answers,set]=useState<Answers>({});
 const [i,go]=useState(0);
 const q=dilemmas[i],a=answers[i];
 function choose(vote:Answers[number]["vote"]){
   set({...answers,[i]:{vote,important:!!a?.important}});
   go(i+1);
 }
 const done=Object.values(answers).filter(item=>item.vote!=null).length;
 return <div className="page">
  <Link href="/kompas" className="link">← Twój kompas</Link>
  <h1>Poznaj swoje poglądy</h1>
  <p className="muted">20 hipotetycznych decyzji w pięciu obszarach. Odpowiedzi pozostają w pamięci tej strony i znikają po jej odświeżeniu.</p>
  {q?<article key={i} className="panel stack">
    <div className="section-title"><span className="overline">{axes[q.axis][0]}</span><span>{i+1} / {dilemmas.length}</span></div>
    <div className="meter"><span style={{width:100*(i+1)/dilemmas.length+"%"}}/></div>
    <h2 className="text-xl font-semibold">{q.question}</h2>
    <details><summary>Co przemawia za każdą opcją?</summary><p className="muted mt-2">{q.context}</p></details>
    <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" className="size-5 shrink-0" checked={!!a?.important} onChange={e=>set({...answers,[i]:{vote:a?.vote??null,important:e.target.checked}})}/>Szczególnie ważne dla mnie · podwójna waga</label>
    {(q.reverse?[1,-1] as const:[-1,1] as const).map((v,n)=><button key={v} className="choice-card action" aria-pressed={a?.vote===v} onClick={()=>choose(v)}><span>{n?"B":"A"}</span>{v===-1?q.left:q.right}</button>)}
    <div className="hrow"><button className="action" aria-pressed={a?.vote===0} onClick={()=>choose(0)}>Obie opcje po równo</button><button className="link" onClick={()=>choose(null)}>Pomiń</button></div>
    <div className="hrow justify-between">{i>0&&<button className="link" onClick={()=>go(i-1)}>← Wstecz</button>}{done>0&&<button className="link" onClick={()=>go(dilemmas.length)}>Wynik po {done} odp. →</button>}</div>
  </article>:<>
   <h2>Twoje priorytety · {done} z 20 odpowiedzi</h2>
   <p className="muted">Położenie znacznika wynika z Twoich decyzji. Środek może oznaczać równowagę lub różne wybory w różnych sprawach. To ćwiczenie do refleksji, bez diagnozy czy rekomendacji partii.</p>
   {valuesResult(answers).map(({name,n,left,right,position,query},k)=><article key={name} className="panel stack">
     <h3 className="section-title">{name}<small>{n} / 4</small></h3>
     {position===null?<p className="muted">Potrzebne co najmniej dwie odpowiedzi w tej dziedzinie.</p>:<>
      <div className="flex justify-between gap-6 text-sm"><span>{left}</span><span className="text-right">{right}</span></div>
      <div className="relative h-2 mx-2 rounded-full bg-linear-to-r from-teal-400 to-sky-400"><span className="absolute top-1/2 size-4 rounded-full -translate-x-1/2 -translate-y-1/2 bg-white border-4 border-slate-800" style={{left:position+"%"}}/></div>
      <strong>{position===50?"Równowaga wyborów":"Częściej po uwzględnieniu wag · "+(position<50?left:right)}</strong></>}
     <details><summary>Przejrzyj wybory</summary><div className="mt-3 stack">{dilemmas.map((d,j)=>d.axis===k?<button className="text-left" key={j} onClick={()=>go(j)}>{d.question}<br/><span className="link">{answers[j]?.vote==null?"Bez odpowiedzi":answers[j].vote===0?"Po równo":answers[j].vote===-1?d.left:d.right}{answers[j]?.important?" · ×2":""} →</span></button>:null)}</div></details>
     <Link href={"/szukaj?q="+encodeURIComponent(query)} className="link">Powiązane sprawy w Sejmie →</Link>
   </article>)}
   <div className="hrow"><button className="action" onClick={()=>go(0)}>Zmień odpowiedzi</button><button className="link" onClick={()=>{set({});go(0)}}>Wyczyść wynik</button></div></>}
  <details className="panel"><summary>Jak wyznaczamy wynik?</summary><p className="mt-2">Każdy wybór przesuwa wynik do jednej z dwóch stron danej skali. Odpowiedź „po równo” wskazuje środek. Liczymy średnią z wagą 1 lub 2. Pominięte pytania nie wpływają na wynik. Cztery sytuacje nie opisują wszystkich poglądów w danym temacie.</p></details>
 </div>
}
