"use client";
import {useState} from "react";
import {normalize} from "@/lib/civic";
import {toggle} from "@/lib/preferences";
export function SelectMps({list,initial}:{list:{id:number;imie_nazwisko:string;partia:string}[];initial:number[]}){
 const [ids,set]=useState(initial),[q,search]=useState("");
 return <form className="stack">
 <div className="hrow">{ids.map(id=><button type="button" className="action" aria-pressed="true" key={id} onClick={()=>set(toggle(ids,id))}>{list.find(p=>p.id===id)?.imie_nazwisko} ×<input type="hidden" name="id" value={id}/></button>)}</div>
 {ids.length<4&&<><input className="field" aria-label="Wyszukaj posła" placeholder="Wpisz nazwisko lub klub" value={q} onChange={e=>search(e.target.value)}/>
 <div className="hrow">{list.filter(p=>!ids.includes(p.id)&&normalize(p.imie_nazwisko+" "+p.partia).includes(normalize(q))).slice(0,q?12:4).map(p=><button key={p.id} type="button" className="action" onClick={()=>{set([...ids,p.id]);search("")}}>+ {p.imie_nazwisko} · {p.partia}</button>)}</div></>}
 <button type="submit" className="primary" disabled={ids.length<2}>Porównaj ({ids.length}/4)</button></form>
}