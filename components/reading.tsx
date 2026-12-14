"use client";
import type {ReactNode} from "react";
import {BookOpenText, ListTree} from "lucide-react";
import {usePrefs} from "@/lib/preferences";

export function ReadingSwitch(){
 const [p,update]=usePrefs();
 return <div role="group" aria-label="Poziom szczegółowości" className="reading-toggle">
  <button type="button" aria-pressed={!p.detailed} onClick={()=>update({detailed:false})}><BookOpenText size={17}/>W skrócie</button>
  <button type="button" aria-pressed={p.detailed} onClick={()=>update({detailed:true})}><ListTree size={17}/>Szczegóły</button>
 </div>
}
export function Reading({brief,detail}:{brief:ReactNode;detail:ReactNode}){
 const [p]=usePrefs();
 return p.detailed?detail:brief;
}
