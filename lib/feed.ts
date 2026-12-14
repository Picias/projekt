import {cache} from "react";
import {getSessionUserId} from "./supabase-server";
import {supabaseAdmin as db} from "./supabase-admin";
import {dayInWarsaw,daysAgo, voteKind} from "./civic";
import {plainTitle} from "./legislative-title";
import {getStageLabel,formatUstawaDate} from "./ustawa";
import {formatVoteLabel} from "./mp-stats";
import {detectImpactAreas} from "./impact";
import {hydrateSubscriptions, type SubscriptionRow} from "./subscriptions-db";
import {fetchTodayVideos,pickPlenaryVideo} from "./sejm-proceedings";
import type {Notice} from "./preferences";
import type {Glosowanie} from "./glosowania";

function calendarDate(value:string|null) {
  if (!value || !Number.isFinite(Date.parse(value))) return "";
  return /(?:Z|[+-]\d\d:?\d\d)$/.test(value) ? dayInWarsaw(new Date(value)) : value.slice(0,10);
}

export const news=cache(async()=>{
  const today=dayInWarsaw(), from=daysAgo(6,today);
  const [laws,decisions,newLaws,votes]=await Promise.all([
    db.from("ustawy").select("id,numer_druku,tytul_oficjalny,data_wplywu,tagi,etap_legislacyjny,zaktualizowano_at").order("data_wplywu",{ascending:false,nullsFirst:false}).limit(75),
    db.from("glosowania").select("*").order("data_glosowania",{ascending:false,nullsFirst:false}).limit(45),
    db.from("ustawy").select("id",{head:true,count:"exact"}).gte("data_wplywu",from).lte("data_wplywu",today),
    db.from("glosowania").select("id",{head:true,count:"exact"}).gte("data_glosowania",from+" 00:00:00 Europe/Warsaw").lt("data_glosowania",daysAgo(-1,today)+" 00:00:00 Europe/Warsaw")
  ]);
  const bills=(laws.data??[]).map(l=>({href:"/ustawy/"+l.id,title:plainTitle(l.tytul_oficjalny),stage:l.etap_legislacyjny,subtitle:formatUstawaDate(l.data_wplywu)+" · "+getStageLabel(l.etap_legislacyjny),date:l.data_wplywu as string,topics:detectImpactAreas(l).map(a=>a.key)}));
  const results=((decisions.data??[]) as Glosowanie[]).map(v=>({href:"/glosowania/"+v.sitting+"/"+v.numer_glosowania,title:v.tytul,subtitle:voteKind(v)+" · "+v.za+" za, "+v.przeciw+" przeciw",date:calendarDate(v.data_glosowania)}));
  const highlights=[...bills,...results].filter(i=>i.date && i.date<=today).sort((a,b)=>b.date.localeCompare(a.date));
  return {today,from,bills,results,highlights,newCount:newLaws.count,voteCount:votes.count,failed:!!laws.error||!!decisions.error};
});

export const following=cache(async()=>{
  const user=await getSessionUserId();
  if(!user)return {owner:"guest",ustawy:[],poslowie:[],activity:[]};
  const {data,error}=await db.from("subscriptions").select("target_type,target_id").eq("user_id",user);
  if(error) throw Error("Nie udało się odczytać obserwacji.");
  const watched=await hydrateSubscriptions((data??[]) as SubscriptionRow[]);
  const ids=watched.poslowie.map(p=>p.id);
  const {data:recent}=ids.length ? await db.from("posel_glosowania").select("sitting,numer_glosowania,tytul,temat,data,glos,posel_id").in("posel_id",ids).order("data",{ascending:false}).limit(60):{data:[]};
  const activity=(recent??[]).map(r=>({href:"/glosowania/"+r.sitting+"/"+r.numer_glosowania,title:r.temat||r.tytul||"Głosowanie",subtitle:watched.poslowie.find(p=>p.id===r.posel_id)?.imie_nazwisko+" · "+formatVoteLabel(r.glos),key:"mp:"+r.posel_id+":"+r.sitting+":"+r.numer_glosowania,date:calendarDate(r.data)}));
  return {...watched,activity,owner:user};
});

export async function alertFeed(){
  const [home,watch,videos]=await Promise.all([news(),following(),fetchTodayVideos()]);
  const {today}=home;
  const monday=daysAgo((new Date(today+"T12:00Z").getUTCDay()+6)%7,today);
  const video=pickPlenaryVideo(videos);
  const items: (Notice & {topics?:string[]})[]=[
    ...watch.ustawy.map(l=>({kind:"law" as const,key:"law:"+l.id+":"+l.etap_legislacyjny,title:plainTitle(l.tytul_oficjalny),subtitle:getStageLabel(l.etap_legislacyjny),date:today,href:"/ustawy/"+l.id})),
    ...watch.activity.map(a=>({...a,kind:"mp" as const})),
    ...home.bills.filter(b=>b.date>=home.from && b.date<=today).map(b=>({...b,key:b.href,kind:"topic" as const})),
    {kind:"week",key:"week:"+monday,href:"/tydzien",title:"Twój tydzień w Sejmie",date:monday}
  ];
  if(video)items.unshift({kind:"live",key:"live:"+video.startDateTime,date:today,title:"Transmisja z sali plenarnej",href:"/obrady"});
  return {owner:watch.owner,items,today,bills:home.bills};
}
