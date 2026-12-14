import {LatestVote} from "./latest-vote";
import Link from "next/link";
import {CalendarDays, Radio, ArrowRight} from "lucide-react";
import {fetchNextPosiedzenie,formatPosiedzenieRange,getCountdownLabel,todayIso} from "@/lib/posiedzenia";
import {fetchTodayVideos, pickPlenaryVideo} from "@/lib/sejm-proceedings";
import {supabaseAdmin} from "@/lib/supabase-admin";
import {plainTitle} from "@/lib/legislative-title";
import {formatObserwujacy,shortenTitle} from "@/lib/ustawa";
import {Rows} from "./actions";
import {cache} from "react";
const calendar=cache(async()=>Promise.all([fetchNextPosiedzenie(),fetchTodayVideos()]));
export async function SessionStrip(){
  const [event,videos]=await calendar();
  const live=pickPlenaryVideo(videos);
  return <Link href="/obrady" className="panel flex gap-3 items-center">
    {live?<Radio className="text-red-400 shrink-0"/>:<CalendarDays className="text-emerald-300 shrink-0"/>}
    <span className="min-w-0 flex-1"><strong className="block">{live?"Transmisja Sejmu":event&&event.data_rozpoczecia>todayIso()?"Posiedzenie "+getCountdownLabel(event,todayIso()).toLowerCase():"Kalendarz Sejmu"}</strong>
    <span className="muted">{live?"Przejdź do odtwarzacza":event?formatPosiedzenieRange(event.data_rozpoczecia,event.data_zakonczenia):"Zobacz porządek obrad"}</span></span><ArrowRight size={17}/></Link>
}
export async function SidePanel(){
  const {data}=await supabaseAdmin.from("ustawy").select("id,tytul_oficjalny,liczba_obserwujacych").gt("liczba_obserwujacych",0).order("liczba_obserwujacych",{ascending:false}).limit(3);
  return <><SessionStrip/><LatestVote/><div className="panel stack"><h2>Popularne w SejmON</h2>{data?.length?<Rows items={data.map(u=>({title:shortenTitle(plainTitle(u.tytul_oficjalny),82),subtitle:formatObserwujacy(u.liczba_obserwujacych),href:"/ustawy/"+u.id}))}/>:<p className="muted">Ranking pojawi się po zebraniu obserwacji.</p>}<Link className="link" href="/ustawy">Przeglądaj ustawy →</Link></div>
    <div className="panel stack"><h2>Na horyzoncie</h2><Link className="link" href="/terminy">Co wejdzie w życie?</Link><Link href="/powiadomienia">Moje powiadomienia</Link><Link href="/przewodnik">Jak czytać dane?</Link></div></>
}
