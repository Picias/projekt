"use client";
import {useSyncExternalStore} from "react";
import type {ImpactAreaKey} from "./impact";
export const alertNames = {monitor:"Druki pasujące do obserwowanych fraz",law:"Etap obserwowanej ustawy",mp:"Głosy obserwowanych posłów",topic:"Nowe projekty w moich tematach",live:"Transmisja Sejmu",week:"Tygodniowy skrót"};
export type AlertKind=keyof typeof alertNames;
export type Item={href:string;title:string;subtitle?:string};
export type Notice=Item & {key:string; date:string; kind:AlertKind};
type Prefs={detailed:boolean;phrases:string[];light:boolean;large:boolean;topics:ImpactAreaKey[];district:number;alerts:AlertKind[];saved:Item[];unread:number;notices:Notice[];snap:Record<string,string>;desktop:boolean;owner:string};
const defaults:Prefs={detailed:false,phrases:[],light:false,large:false,topics:[],district:0,alerts:["law","mp","topic","week"],saved:[],unread:0,notices:[],snap:{},desktop:false,owner:""};
const key="sejmon:settings:2";
let cached:Prefs | undefined;
function read(){
  if(!cached){
    try{ cached={...defaults,district:Number(localStorage.getItem("sejmon:moj-okreg"))||0,...JSON.parse(localStorage.getItem(key) || "{}")}; }
    catch{cached=defaults}
  }
  return cached!;
}
function subscribe(fn:()=>void) {
  function sync(e:StorageEvent){if(e.key===key){cached=undefined;fn()}}
  window.addEventListener("storage",sync);
  window.addEventListener(key,fn);
  return ()=>{window.removeEventListener("storage",sync);window.removeEventListener(key,fn)}
}
export function updatePrefs(patch:Partial<Prefs>){
  cached={...read(),...patch};
  try{localStorage.setItem(key,JSON.stringify(cached));localStorage.setItem("sejmon:moj-okreg",String(cached.district))}catch{}
  window.dispatchEvent(new Event(key));
}
export function usePrefs(){
  return [useSyncExternalStore(subscribe,read,()=>defaults),updatePrefs] as const;
}
export function toggle<T>(values:T[],value:T){return values.includes(value)?values.filter(v=>v!==value):[...values,value]}
