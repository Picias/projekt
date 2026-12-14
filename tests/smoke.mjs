// Render production pages against deterministic test doubles. The copy keeps the
// fixture data out of Next's real fetch cache. Never forward a request to a service.
import {createServer} from "node:http";
import {cpSync,existsSync,mkdtempSync,rmSync} from "node:fs";
import path from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";
import next from "next";
import {load} from "cheerio";

if(!existsSync(".next/BUILD_ID")) throw Error("Run npm run build first.");
const work=mkdtempSync(path.resolve("node_modules","sejmon-test-"));
const nativeFetch=globalThis.fetch;
const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Warsaw"}).format(new Date());
const bill={id:1,numer_druku:"30",tytul_oficjalny:"Rządowy projekt ustawy o edukacji",data_wplywu:today,etap_legislacyjny:"sejm",tagi:["Edukacja"],liczba_obserwujacych:10,ai_w_skrocie:"Tekst testowy druku.",zaktualizowano_at:today};
const people=["Jan Przykład","Anna Testowa"].map((imie_nazwisko,i)=>({id:i+1,imie_nazwisko,imie:imie_nazwisko.split(" ")[0],nazwisko:imie_nazwisko.split(" ")[1],partia:"KL",okreg_numer:39,okreg_wyborczy:"Poznań",aktywny:true}));
const vote={title:"Projekt ustawy (druk nr 30)",topic:"głosowanie nad całością projektu.",sitting:3,votingNumber:4,date:today,yes:210,no:190,abstain:60,notParticipating:0,majorityVotes:231,kind:"ELECTRONIC",votes:Array.from({length:460},(_,i)=>({MP:i+1,club:"KL",vote:i<210?"YES":i<400?"NO":"ABSTAIN"}))};
const tables={
  ustawy:[bill],poslowie:people,
  posel_frekwencja:[{frekwencja_procent:90,total_glosowan:10,uczestniczyl_w:9,zaktualizowano_at:today}],
  glosowania:[{id:1,sitting:3,numer_glosowania:4,tytul:vote.title,temat:vote.topic,ustawa_id:1,data_glosowania:today,za:210,przeciw:190,wstrzymalo_sie:60,nieobecni:0}],
  posel_glosowania:[{sitting:3,numer_glosowania:4,tytul:vote.title,temat:vote.topic,glos:"YES",zgodnosc_klubowa:true,data:today}],
  glosy_poslow:Array.from({length:460},(_,i)=>({posel_id:i+1,klub:"KL",glos:i<210?"ZA":i<400?"PRZECIW":"WSTRZYMAL_SIE",poslowie:people[i]??{id:i+1,imie_nazwisko:"Poseł "+(i+1)}})),
  posiedzenia:[{id:"s",numer:3,tytul:"Posiedzenie",data_rozpoczecia:today,data_zakonczenia:today}]
};
const sitting={number:3,title:"Posiedzenie testowe",dates:[today],current:true};
const api={
  "/proceedings":[sitting],"/proceedings/current":sitting,
  "/clubs":[{id:"KL",name:"Klub testowy"}],"/committees":[{code:"EDU",name:"Komisja testowa"}],
  "/committees/EDU/members":[{id:1,lastFirstName:"Przykład Jan"}],
  "/clubs/KL/members":[{id:1,lastFirstName:"Przykład Jan"}],
  "/MP/1":{id:1,email:"test@example.invalid"},
  "/processes/30":{ELI:"DU/2025/620",stages:[{stageName:"Sprawozdanie komisji",date:today,printNumber:"34"}]},
  "/eli/acts/DU/2025/620":{type:"Ustawa",ELI:"DU/2025/620",promulgation:"2025-05-12",entryIntoForce:"2025-06-01"},
  "/votings":[{proceeding:3,date:today}],"/votings/3":[vote],"/votings/3/4":vote,
  "/votings/search":[vote],
  "/votings/3/5":{sitting:3,votingNumber:5,title:"Wybór",kind:"ON_LIST",votingOptions:[{option:"Opcja testowa",votes:77}]},
  "/votings/3/6":{...vote,votingNumber:6,totalVoted:450}
};
let offline=false, unexpectedWrites=0;
globalThis.fetch=async (input,opts={})=>{
  const url=new URL(typeof input==="string"?input:input.url??input);
  if(url.hostname==="127.0.0.1")return nativeFetch(input,opts);
  const method=opts.method??input.method??"GET";
  if(!["GET","HEAD"].includes(method)){unexpectedWrites++;throw Error("Write blocked");}
  if(offline)return Response.json({message:"PRIVATE_TEST_FAILURE"},{status:400});
  if(url.pathname.includes("/rest/v1/")){
    const key=url.pathname.split("/").at(-1);
    let list=tables[key]??[];
    if(url.searchParams.get("id")?.startsWith("eq."))list=list.filter(r=>r.id===Number(url.searchParams.get("id").slice(3)));
    const single=new Headers(opts.headers??input.headers).get("accept")?.includes("vnd.pgrst.object");
    const headers={"Content-Range":"0-0/"+list.length};
    return method==="HEAD"?new Response(null,{headers}):Response.json(single?list[0]??null:list,{headers});
  }
  if(url.pathname.includes("/storage/"))return Response.json({},{status:404});
  return Response.json(api[url.pathname.replace(/^\/sejm\/term10/,"")]??[]);
};
process.env.NODE_ENV="production";
process.env.NEXT_TELEMETRY_DISABLED="1";
process.env.SUPABASE_SERVICE_ROLE_KEY="fixture-service";
process.env.NEXT_PUBLIC_SUPABASE_URL="https://sejmon.test.invalid";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY="fixture-anon";
let server,app;
try{
  cpSync(".next",path.join(work,".next"),{recursive:true,filter:f=>!["cache","dev","standalone"].includes(path.basename(f))});
  cpSync("public",path.join(work,"public"),{recursive:true});
  app=next({dev:false,dir:work,hostname:"127.0.0.1"});
  await app.prepare();
  server=createServer(app.getRequestHandler());
  server.listen(0,"127.0.0.1");
  await once(server,"listening");
  const base="http://127.0.0.1:"+server.address().port;
  if(process.argv.includes("--preview")){
    console.log("Preview",base);
    await new Promise(resolve=>{
      const timer=setTimeout(resolve,600000);
      process.once("SIGINT",()=>{clearTimeout(timer);resolve()});
    });
  }
  const pages=[
    ["/","Co słychać w Sejmie?","Sprawdź głosy posłów","Kto Cię reprezentuje?"],["/ustawy","Edukacji"],["/ustawy/1","Zapytaj o ustawę","Sprawozdanie komisji","1 czerwca 2025","Dokumenty źródłowe","Sprawozdanie · druk 34"],
    ["/ustawy/1/glosowanie","Głosowanie"],["/poslowie","Przykład"],["/poslowie/1","Przykład"],
    ["/porownaj?id=1&id=2","Testowa","100% zgodności"],
    ["/porownaj?id=1&id=2&widok=rozne","Historia (0)"],
    ["/kompas","Twój kompas","Szybki kompas","Projekt 1 z 1","Gdybyś był posłem"],["/poglady","Poznaj swoje poglądy","Szczególnie ważne"],["/quiz","Quiz tygodnia","Pytanie 1 z 1"],["/szukaj?q=edukacji","Edukacji"],
    ["/obrady","Obrady"],["/glosowania","Głosowania"],["/glosowania/3/4","NIE PRZYJĘTO","231","460 miejsc","Symulator większości","Całość ustawy"],
    ["/glosowania/3/5","Głosowanie na listę","Opcja testowa","77"],
    ["/glosowania/3/6","Brak spójnych danych"],
    ["/glosowania/archiwum?q=ustawy","Wyniki z API Sejmu","Nie przyjęto"],
    ["/glosowania/archiwum?od=2026-03-01&do=2026-01-11","Data końcowa nie może"],
    ["/login?tryb=rejestracja","Rejestracja","Na początek wystarczy"],
    ["/senat?etap=weto","Weta","Wszystkie druki z tego etapu"],
    ["/wystapienia","Przykład"],["/wystapienia?id=1","Przykład"],["/kluby?id=KL","Klub testowy"],
    ["/komisje?id=EDU","Komisja testowa"],["/senat","Senat"],["/obietnice","Od deklaracji","Monitoruj własny temat"],
    ["/przewodnik","Kworum"],["/terminy","Co wchodzi"],["/tydzien","Sejm w 60 sekund"],
    ["/wiecej","Mój Sejm"],["/powiadomienia","Powiadomienia"],["/zapisane","Na później"],
    ["/onboarding","Krok"],["/ustawienia","Jasny motyw"],["/zglos","Zgłoś błąd"]
  ];
  async function check([route,...expected]){
    const res=await nativeFetch(base+route,{redirect:"manual",signal:AbortSignal.timeout(15000)});
    const html=await res.text();
    const $=load(html);
    $("script,style").remove();
    const text=$("body").text().replace(/\s+/g," ");
    assert.equal(res.status,200,route+" status "+res.status);
    assert.ok(!html.includes("PRIVATE_TEST_FAILURE")&&!html.includes('id="__next_error__"'),route+" error");
    for(const target of expected)assert.ok(text.toLowerCase().includes(target.toLowerCase()),route+" missing "+target+" · "+text.slice(0,540));
    console.log("OK",route);
  }
  let failures=0;
  for(const page of pages){
    try{await check(page)}catch(error){failures++;console.error(error.message)}
  }
  for(const [route,body,status] of [["analiza",{num:"30",mode:"zasady"},401],["analiza",{num:"30",mode:"pytanie"},400],["generate-ai",{numer_druku:"30"},401],["zglos",{path:"/ustawy/1",opis:"Opis testowy"},401]]){
    const res=await nativeFetch(base+"/api/"+route,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    assert.equal(res.status,status,route);
  }
  const feed=await (await nativeFetch(base+"/api/feed")).json();
  assert.equal(feed.bills[0].stage,"sejm");
  assert.equal(feed.owner,"guest");
  offline=true;
  await check(["/ustawy/999","Spróbuj ponownie"]);
  assert.equal(unexpectedWrites,0);
  assert.equal(failures,0);
  console.log(pages.length+" pages, 4 form checks, 1 outage. No external writes.");
}catch(error){
  console.error(error);
  process.exitCode=1;
}finally{
  if(server) {server.closeAllConnections();server.close()}
  if(app)await app.close();
  globalThis.fetch=nativeFetch;
  if(path.dirname(work)===path.resolve("node_modules")&&path.basename(work).startsWith("sejmon-test-"))rmSync(work,{force:true,recursive:true});
}
