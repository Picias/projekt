import {cache} from "react";
import {fetchSejmJson,mapWithConcurrency,SEJM_API_BASE,SEJM_TERM} from "@/lib/sejm-api";
export const sejm=SEJM_API_BASE+"/sejm/term"+SEJM_TERM;
type Group={id?:string;name:string;code?:string;scope?:string;membersCount?:number;dismissalDate?:string};
type Member={id:number;lastFirstName:string;club?:string;joinDate?:string;leaveDate?:string;function?:string};
export const groups=cache((which:"clubs"|"committees")=>fetchSejmJson<Group[]>(sejm+"/"+which,86400));
export const members=cache((which:"clubs"|"committees",code:string)=>fetchSejmJson<Member[]>(sejm+"/"+which+"/"+encodeURIComponent(code)+"/members",{revalidate:86400,timeoutMs:5000}));
export async function membership(id:number){
  const clubs=await groups("clubs");
  if(!clubs)return [];
  return (await mapWithConcurrency(clubs.filter(c=>c.id),4,async c=>
    (await members("clubs",c.id!))?.filter(r=>r.id===id).map(r=>({name:c.name,from:r.joinDate,to:r.leaveDate}))??[]
  )).flat().sort((a,b)=>(a.from??"").localeCompare(b.from??""));
}
