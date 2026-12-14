"use client";
import {useState} from "react";
export function ClubHistory({id}:{id:number}){
 const [rows,set]=useState<{name:string;from?:string;to?:string}[]|null>(null);
 return <details className="panel prose-box" onToggle={e=>{if(e.currentTarget.open&&!rows)fetch("/api/mp/"+id+"/clubs").then(r=>r.json()).then(set).catch(()=>set([]))}}>
 <summary>Historia przynależności klubowej</summary>
 {!rows?<p>Sprawdzam wykazy klubów…</p>:rows.length?rows.map((r,i)=><p key={i}>{r.name}<br/><span className="muted">{r.from??"Brak daty początku"} – {r.to??"brak daty końca"}</span></p>):<p>Brak dostępnych wpisów w wykazach klubów.</p>}
 <p className="muted">Tylko wpisy udostępnione przez kluby w danych Sejmu X kadencji. Historia może być niepełna.</p></details>
}