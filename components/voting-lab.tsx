"use client";
import {useState,useEffect,useRef} from "react";
import Link from "next/link";
import {clubsAtVote,simulate,outliers,options,type Count,type Scenario} from "@/lib/lab";
import type {VotingDetailsVote} from "@/lib/sejm-voting";
import {formatVoteLabel} from "@/lib/mp-stats";

export function VotingLab({votes,actual,threshold,type}:{votes:VotingDetailsVote[];actual:Count;threshold:number|null;type?:string}){
 const panel=useRef<HTMLDetailsElement>(null);
 useEffect(()=>{
   function locate(){if(panel.current&&location.hash==="#symulator")panel.current.open=true}
   locate();
   window.addEventListener("hashchange",locate);
   return ()=>window.removeEventListener("hashchange",locate);
 },[]);
 const [changes,set]=useState<Scenario>({});
 const initial=simulate(votes,{},type);
 const model=simulate(votes,changes,type);
 const sum=model.yes+model.no+model.abstain;
 const changed=Object.values(changes).some(Boolean);
 const consistent=initial.yes===actual.yes&&initial.no===actual.no&&initial.abstain===actual.abstain&&new Set(votes.map(v=>v.MP)).size===votes.length;
 const available=consistent&&initial.passed!==null&&((type==="SIMPLE_MAJORITY"&&threshold===actual.no+1)||initial.threshold===threshold);
 const splits=outliers(votes);
 return <>
  <details className="panel" id="symulator" ref={panel}>
   <summary>Symulator większości</summary>
   {!available?<p className="muted mt-3">Symulacja wymaga spójnej listy głosów i rozpoznanej reguły większości.</p>:<div className="stack mt-4">
    <p>Jak zmieniłby się wynik, gdyby wszyscy głosujący z wybranego klubu zagłosowali tak samo? Zachowujemy frekwencję i przeliczamy próg.</p>
    <p className="muted">Wynik rzeczywisty · {actual.yes} za, {actual.no} przeciw, {actual.abstain} wstrzymujących się</p>
    <div className="dossier" role="status" aria-live="polite">
      <small className="overline">{changed?"Twój scenariusz":"Punkt wyjścia"} · symulacja</small>
      <h3 className="text-xl font-bold">{model.passed?"Przyjęto":"Nie przyjęto"} · {model.yes} za</h3>
      <div className="result-band">{[model.yes,model.no,model.abstain].map((n,i)=><span key={i} style={{width:100*n/sum+"%",background:["#34cd99","#fb7185","#f9ce54"][i]}}/>)}</div>
      <p>Przeciw {model.no} · Wstrzymanie {model.abstain}</p>
      <p className="muted">{type==="SIMPLE_MAJORITY"?"Wymagane więcej za niż przeciw. Przy tym rozkładzie głosów":"Wymagany próg"} · {model.threshold} za</p>
    </div>
    {clubsAtVote(votes).map(([club,rows])=>{
     const n=rows.filter(r=>options.includes(r.vote)).length;
     return n>0?<label key={club} className="sim-row"><b>{club} · {n}</b>
      <select className="field" aria-label={"Scenariusz · "+club} value={changes[club]||""} onChange={e=>set({...changes,[club]:e.target.value})}>
        <option value="">Jak w Sejmie</option><option value="YES">Wszyscy za</option><option value="NO">Wszyscy przeciw</option><option value="ABSTAIN">Wstrzymanie</option>
      </select></label>:null;
    })}
    <button className="action" disabled={!changed} onClick={()=>set({})}>Przywróć rzeczywiste głosy</button>
   </div>}
  </details>
  {consistent&&<details className="panel"><summary>Kto głosował inaczej niż większość klubu?</summary><div className="stack mt-4">
   <p className="muted">Połowa głosów to za mało, by wskazać większość. Liczymy za, przeciw i wstrzymanie w dniu głosowania. Pomijamy niezrzeszonych i brak głosu.</p>
   {!splits.length&&<p>Brak rozbieżności przy jednoznacznej większości.</p>}
   {splits.map(g=><div key={g.club} className="stack"><b>{g.club} · {g.total-g.different.length} z {g.total} · {formatVoteLabel(g.majority)}</b>
    <div className="rows">{g.different.map(v=><Link key={v.MP} href={"/poslowie/"+v.MP}><span>{[v.firstName,v.lastName].filter(Boolean).join(" ")||"Poseł "+v.MP}</span><b>{formatVoteLabel(v.vote)}</b></Link>)}</div>
   </div>)}</div></details>}
 </>
}
