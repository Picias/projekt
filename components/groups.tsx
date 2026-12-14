import Link from "next/link";
import {groups,members,sejm} from "@/lib/groups";
import {SejmTabs} from "./bottom-nav";
import {Retry,Rows} from "./actions";
export default async function Groups({type,code}:{type:"clubs"|"committees";code?:string}){
 const list=await groups(type);
 const club=type==="clubs", path=club?"/kluby":"/komisje";
 const active=code?list?.find(g=>(club?g.id:g.code)===code):null;
 const people=active&&code?await members(type,code):null;
 return <div className="page"><SejmTabs/><h1>{active?.name??(club?"Kluby i koła":"Komisje sejmowe")}</h1>
 {active&&code?<><Link className="link" href={path}>← Pełna lista</Link>{active.scope&&<p>{active.scope.replace(/<[^>]+>/g," ")}</p>}
 <h2>Członkowie</h2>{people?.length?<Rows items={people.map(p=>({title:p.lastFirstName,subtitle:[p.club,p.function,p.leaveDate?"do "+p.leaveDate:""].filter(Boolean).join(" · "),href:"/poslowie/"+p.id}))}/>:<Retry>Nie udało się potwierdzić składu.</Retry>}</>:list?.length?<Rows items={list.filter(g=>club?g.id:g.code).map(g=>({title:g.name,subtitle:club?g.id+" · "+(g.membersCount??"—")+" os.":g.code+(g.dismissalDate?" · zakończona":""),href:path+"?id="+encodeURIComponent((club?g.id:g.code)!)}))}/>:<Retry/>}
 <a className="link" href={sejm+"/"+type} target="_blank" rel="noreferrer">Dane Sejmu ↗</a></div>
}