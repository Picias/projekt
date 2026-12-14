import type {Glosowanie} from "./glosowania";
import {percent} from "./civic";
export type Ballot={id:number;name:string;club:string|null;vote:string};
export type Comparison={title:string;href:string;mine:string;topics:string[];ballots:Ballot[]};
export function compareVotes(cases:Comparison[],topic="",byClub=false) {
 const seen=new Set<string>();
 const entries=new Map<string,{name:string;href:string;votes:{title:string;mine:string;vote:string;href:string}[]}>();
 for(const c of cases){
  if(!["ZA","PRZECIW"].includes(c.mine)||topic&&!c.topics.includes(topic))continue;
  if(seen.has(c.href))continue;
  seen.add(c.href);
  const unique=new Map<number,Ballot>();
  const disputed=new Set<number>();
  for(const b of c.ballots){
    const previous=unique.get(b.id);
    if(previous && (previous.vote!==b.vote || previous.club!==b.club))disputed.add(b.id);
    unique.set(b.id,b);
  }
  const casts=[...unique.values()].filter(b=>!disputed.has(b.id) && ["ZA","PRZECIW","WSTRZYMAL_SIE"].includes(b.vote));
  const counts=new Map<string,Record<string,number>>();
  if(byClub)for(const b of casts){
    if(!b.club||/^niez/i.test(b.club))continue;
    const scores=counts.get(b.club)??{};
    scores[b.vote]=(scores[b.vote]??0)+1;
    counts.set(b.club,scores);
  }
  const lines=byClub?[...counts].flatMap(([name,scores])=>{
    const sorted=Object.entries(scores).sort((a,b)=>b[1]-a[1]);
    return sorted[0][1]===sorted[1]?.[1]?[]:[{id:0,name,vote:sorted[0][0]}];
  }):casts;
  for(const b of lines){
    const k=byClub?b.name:String(b.id);
    const e=entries.get(k)??{name:b.name,href:byClub?"/kluby?id="+encodeURIComponent(k):"/poslowie/"+k,votes:[] as {title:string;mine:string;vote:string;href:string}[]};
    e.votes.push({title:c.title,mine:c.mine,vote:b.vote,href:c.href});
    entries.set(k,e);
  }
 }
 return [...entries.values()].map(e=>({...e,rate:percent(e.votes.filter(v=>v.vote===v.mine).length,e.votes.length)!})).sort((a,b)=>b.rate-a.rate||b.votes.length-a.votes.length||a.name.localeCompare(b.name,"pl"));
}

// Pomiń niepełne, zdublowane i niespójne głosy imienne.
export function completeBallots(v:Pick<Glosowanie,"za"|"przeciw"|"wstrzymalo_sie">,ballots:Ballot[]){
  const total=v.za+v.przeciw+v.wstrzymalo_sie;
  if(total<230||total>460||ballots.length>460||
    new Set(ballots.map(b=>b.id)).size!==ballots.length)return false;
  return ballots.filter(b=>b.vote==="ZA").length===v.za &&
    ballots.filter(b=>b.vote==="PRZECIW").length===v.przeciw &&
    ballots.filter(b=>b.vote==="WSTRZYMAL_SIE").length===v.wstrzymalo_sie;
}
