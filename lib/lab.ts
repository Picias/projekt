import type {VotingDetailsVote} from "./sejm-voting";
import {votingThreshold} from "./civic";

export type Count={yes:number;no:number;abstain:number};
export type Scenario=Record<string,string>;
export function clubsAtVote(votes:VotingDetailsVote[]){
 const groups=new Map<string,VotingDetailsVote[]>();
 for(const v of votes){
  const k=v.club?.trim()||"niez.";
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k)!.push(v);
 }
 return [...groups].sort((a,b)=>b[1].length-a[1].length);
}

export const options=["YES","NO","ABSTAIN"];
export function outliers(votes:VotingDetailsVote[]){
 return clubsAtVote(votes).flatMap(([club,rows])=>{
  if(/^niez/i.test(club))return [];
  const cast=rows.filter(v=>options.includes(v.vote));
  const majority=options.find(opt=>cast.filter(v=>v.vote===opt).length>cast.length/2);
  if(!majority)return [];
  const different=cast.filter(v=>v.vote!==majority);
  return different.length?[{club,majority,different,total:cast.length}]:[];
 });
}
export function simulate(votes:VotingDetailsVote[],changes:Scenario,type?:string){
 const next={yes:0,no:0,abstain:0};
 for(const ballot of votes){
  if(!options.includes(ballot.vote))continue;
  const vote=changes[ballot.club?.trim()||"niez."]||ballot.vote;
  if(vote==="YES")next.yes++;
  if(vote==="NO")next.no++;
  if(vote==="ABSTAIN")next.abstain++;
 }
 const threshold=votingThreshold({...next,majorityType:type});
 return {...next,threshold,passed:threshold===null?null:next.yes>=threshold};
}
