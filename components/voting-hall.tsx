import {Hall} from "./hall";
import type {VotingDetailsVote} from "@/lib/sejm-voting";
import {supabaseAdmin as db} from "@/lib/supabase-admin";
export async function VotingHall({votes}:{votes:VotingDetailsVote[]}){
 const rows=(await db.from("poslowie").select("id,imie_nazwisko,okreg_numer")).data;
 const lookup=new Map(rows?.map(p=>[p.id,p]));
 return <Hall seats={votes.filter(v=>v.MP).map(v=>{
    const p=lookup.get(v.MP);
    return {name:p?.imie_nazwisko||[v.firstName,v.lastName].filter(Boolean).join(" ")||"Poseł "+v.MP,id:v.MP,district:p?.okreg_numer,club:v.club||"niez.",vote:v.vote};
 })}/>
}