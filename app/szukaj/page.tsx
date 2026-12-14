import {getProcess,stageFor} from "@/lib/process";
import {searchPrints} from "@/lib/catalog";
import {documentKind,isBill,searchTerms} from "@/lib/documents";
import {extractDrukNumbers} from "@/lib/glosowania";
import Link from "next/link";
import {supabaseAdmin as db} from "@/lib/supabase-admin";
import {groups} from "@/lib/groups";
import {fetchProceedings} from "@/lib/sejm-proceedings";
import {normalize,voteKind} from "@/lib/civic";
import {plainTitle} from "@/lib/legislative-title";
import {getStageLabel} from "@/lib/ustawa";
import {Rows,Retry} from "@/components/actions";
import type {Item} from "@/lib/preferences";

async function Results({q}:{q:string}){
 const {print,text}=searchTerms(q);
 const pattern="%"+text.replace(/[acelnosz]/g,"_").split(/\s+/).join("%")+"%";
 const [laws,people,votes,questions,committees,clubs,sessions]=await Promise.all([
   searchPrints(q),
   db.from("poslowie").select("id,imie_nazwisko,partia,okreg_wyborczy").order("imie_nazwisko").limit(900),
   db.from("glosowania").select("sitting,numer_glosowania,tytul,temat").or("tytul.ilike."+pattern+",temat.ilike."+pattern).order("data_glosowania",{ascending:false}).limit(80),
   db.from("interpelacje").select("id,tytul").ilike("tytul",pattern).order("data",{ascending:false}).limit(100),
   groups("committees"),groups("clubs"),fetchProceedings()
 ]);
 const match=(s:string)=>normalize(q).split(/\s+/).every(w=>normalize(s).includes(w));
 const mps=people.data?.filter(p=>match([p.imie_nazwisko,p.partia,p.okreg_wyborczy].join(" "))).slice(0,12)??[];
 const specific=print?laws.data.find(l=>normalize(l.numer_druku)===print&&isBill(l.tytul_oficjalny)):null;
 const fresh=specific?await getProcess(specific.numer_druku):null;
 const sections:[string,Item[]][]=[
   ["Projekty ustaw",laws.data.filter(l=>isBill(l.tytul_oficjalny)).map(l=>({href:"/ustawy/"+l.id,title:plainTitle(l.tytul_oficjalny),subtitle:"Druk "+l.numer_druku+(fresh&&specific?.id===l.id?" · "+getStageLabel(stageFor(fresh,l.etap_legislacyjny))+" · Sejm":" · kopia · "+getStageLabel(l.etap_legislacyjny)+(l.zaktualizowano_at?" · "+l.zaktualizowano_at.slice(0,10):""))}))],
   ["Pozostałe druki",laws.data.filter(l=>!isBill(l.tytul_oficjalny)).map(l=>({href:"/ustawy/"+l.id,title:l.tytul_oficjalny,subtitle:documentKind(l.tytul_oficjalny)+" · druk "+l.numer_druku}))],
   ["Posłowie",mps.map(p=>({title:p.imie_nazwisko,subtitle:[p.partia,p.okreg_wyborczy].filter(Boolean).join(" · "),href:"/poslowie/"+p.id}))],
   ["Głosowania",votes.data?.filter(v=>print?extractDrukNumbers(v.tytul).some(n=>normalize(n)===print):match(v.tytul+" "+(v.temat||""))).slice(0,12).map(v=>({title:[v.temat,v.tytul].filter(Boolean).join(" · "),subtitle:voteKind(v)+" · "+v.sitting+"/"+v.numer_glosowania,href:"/glosowania/"+v.sitting+"/"+v.numer_glosowania}))??[]],
   ["Komisje",committees?.filter(c=>c.code&&match(c.name+" "+c.code)).map(c=>({title:c.name,href:"/komisje?id="+encodeURIComponent(c.code!)}))??[]],
   ["Kluby i koła",clubs?.filter(c=>c.id&&match(c.name+" "+c.id)).map(c=>({title:c.name,href:"/kluby?id="+encodeURIComponent(c.id!)}))??[]],
   ["Posiedzenia",sessions.filter(s=>s.dates.length&&match([s.title,s.number,...s.dates].join(" "))).slice(-10).reverse().map(s=>({title:s.title||"Posiedzenie "+s.number,subtitle:s.dates.join(" · "),href:"/obrady?date="+s.dates[0]}))],
   ["Interpelacje",Array.from(new Map(questions.data?.filter(r=>match(r.tytul)).map(r=>[r.id,r])).values()).slice(0,10).map(i=>({title:i.tytul,href:"/interpelacje/"+i.id}))],
   ["Wystąpienia według mówcy",mps.map(p=>({title:p.imie_nazwisko,href:"/wystapienia?id="+p.id}))]
 ];
 const failed=laws.error||people.error||votes.error||questions.error||!committees||!clubs||!sessions.length;
 return <>
   {sections.filter(([,items])=>items.length>0).map(([label,items])=><section className="stack" key={label}><h2>{label}</h2><Rows items={items}/></section>)}
   {!sections.some(([,items])=>items.length)&&!failed&&<p className="panel">Brak wyników. Spróbuj krótszej frazy albo numeru druku.</p>}
   {failed&&<Retry>Część źródeł jest niedostępna. Wyniki mogą być niepełne.</Retry>}
 </>;
}
export default async function Search({searchParams}:{searchParams:Promise<{q?:string}>}){
 const raw=(await searchParams).q;
 const q=typeof raw==="string"?raw.slice(0,90).replace(/[^\p{L}\d +\-]/gu," ").trim().replace(/^druk\s+(nr\s+)?(?=\d)/i,""):"";
 return <div className="page"><h1>Szukaj w SejmON</h1>
   <form className="flex gap-2"><input className="field flex-1" type="search" aria-label="Fraza" maxLength={90} required placeholder="Nazwisko, temat lub druk" name="q" defaultValue={q}/><button className="primary">Szukaj</button></form>
   {q?<Results q={q}/>:<><h2>Przykładowe wyszukiwania</h2><div className="tabs">{["800+","świadczenia","zdrowie","edukacja","Poznań"].map(w=><Link key={w} href={"/szukaj?q="+encodeURIComponent(w)}>{w}</Link>)}</div></>}
   <Link href="/przewodnik" className="link">Słownik sejmowy →</Link>
 </div>
}
