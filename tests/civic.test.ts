import test from "node:test";
import {freezerCutoffIsoDate} from "../lib/ustawa-filters";
import assert from "node:assert/strict";
import {votingThreshold,alignment,voteKind,dayInWarsaw,daysAgo,isBroadcast,principalVote} from "../lib/civic";
import {resolveVotingOutcome,resolveClubLine} from "../lib/sejm-voting";
import {eliId,flattenStages,processStage,reportNumbers} from "../lib/process";
import {getLawProximity,getWalletImpact} from "../lib/impact";
import {getStageLabel} from "../lib/ustawa";
import {findDistricts} from "../lib/districts";
import {compareRecords,recentParticipation} from "../lib/comparison";
import {matchingBills} from "../lib/monitor";
import {documentPair,citedItems} from "../lib/evidence";
import {compareVotes} from "../lib/compass";
import {positions} from "../components/hall";
import type {Glosowanie} from "../lib/glosowania";

const counts={yes:210,no:190,abstain:60};
test("Zamrażarka przesuwa granicę o północy w Polsce",()=>{
  assert.equal(freezerCutoffIsoDate(new Date("2026-06-30T21:59:59Z")), "2026-01-01");
  assert.equal(freezerCutoffIsoDate(new Date("2026-06-30T22:00:00Z")), "2026-01-02");
});
test("Próg z API jest ważniejszy niż porównanie za i przeciw",()=>{
  assert.equal(resolveVotingOutcome({...counts,majorityVotes:231,majorityType:"SIMPLE_MAJORITY"}).outcome,"rejected");
  assert.equal(resolveVotingOutcome({...counts,majorityVotes:210}).outcome,"passed");
});
test("Różne większości i zaokrąglenia",()=>{
  for(const [majorityType,expected] of Object.entries({SIMPLE_MAJORITY:201,ABSOLUTE_MAJORITY:231,MAJORITY_TWO_THIRDS:307,MAJORITY_THREE_FIFTHS:276,STATUTORY_MAJORITY_TWO_THIRDS:307,ABSOLUTE_STATUTORY_MAJORITY:231})){
    assert.equal(votingThreshold({...counts,majorityType}),expected);
  }
  assert.equal(votingThreshold({yes:120,no:120,abstain:1,majorityType:"MAJORITY_THREE_FIFTHS"}),145);
});
test("Braki danych, lista, nierealna liczba głosów lub brak kworum",()=>{
  for(const d of [counts,{}, {...counts,kind:"ON_LIST",majorityVotes:200},{...counts,yes:500,majorityVotes:200},{yes:100,no:10,abstain:0,majorityVotes:56}]){
    assert.equal(resolveVotingOutcome(d).outcome,"inconclusive");
  }
});
test("Poprawki i wnioski o odrzucenie nie zastępują głosowania końcowego",()=>{
  const final={tytul:"Głosowanie nad całością projektu ustawy",temat:null} as Glosowanie;
  const amendment={...final,temat:"Głosowanie nad poprawką nr 3"};
  assert.equal(voteKind(final),"Całość ustawy");
  assert.equal(voteKind(amendment),"Poprawka lub wniosek");
  assert.equal(voteKind({...final,temat:"Wniosek o odrzucenie projektu ustawy"}),"Wniosek o odrzucenie");
  assert.equal(voteKind({...final,temat:"Głosowanie nad wnioskiem Senatu"}),"Inne głosowanie");
  assert.equal(principalVote([amendment,final]),final);
  assert.equal(principalVote([]),null);
});
test("Remis klubu, posłowie niezrzeszeni i pusta próba",()=>{
  const votes=["YES","NO","ABSENT"].map((vote,MP)=>({MP,club:"X",vote}));
  assert.equal(resolveClubLine(votes,"X").line,null);
  assert.equal(resolveClubLine([{MP:1,club:"niez.",vote:"YES"}],"niez.").line,null);
  assert.deepEqual(alignment([]),{rate:null,total:0});
  assert.deepEqual(alignment([{glos:"YES",zgodnosc_klubowa:true},{glos:"NO",zgodnosc_klubowa:false},{glos:"NO_VOTE",zgodnosc_klubowa:false},{glos:"YES",zgodnosc_klubowa:null}]),{rate:50,total:2});
});
test("Ogłoszenie ustawy nie ogłasza rozpoczęcia obowiązywania",()=>{
  const law={ELI:"DU/2025/620",stages:[{stageName:"Podpisanie ustawy"}]};
  assert.equal(eliId({displayAddress:"Dz.U. 2025 poz. 620"}),law.ELI);
  assert.equal(getStageLabel(processStage(law)),"Ogłoszona");
  assert.equal(getLawProximity("opublikowana").label,"Ogłoszona");
  assert.equal(processStage({stages:law.stages}),"podpisana");
});
test("Zagnieżdżone etapy, weto i powiązane sprawozdania",()=>{
  const stages=[{stageName:"Sprawozdanie komisji",printNumber:"124",children:[{stageName:"Weto Prezydenta"}]}];
  assert.equal(processStage({stages}),"weto");
  assert.equal(processStage({stages:[{stageName:"Wycofanie projektu"}]}),"wycofana");
  assert.equal(processStage({stages:[{stageName:"Odrzucenie projektu"}]}),"odrzucona");
  assert.deepEqual(reportNumbers("8",flattenStages(stages)),["8","124"]);
});
test("Sam temat nie uprawnia do wniosku o kosztach",()=>{
  const s={tytul_oficjalny:"Podatki i finanse",tagi:["Podatki"]};
  assert.equal(getWalletImpact(s).level,"unknown");
  assert.equal(getWalletImpact({...s,ai_co_zmienia:"Obniżenie opłat o 30 zł."}).level,"direct");
});
test("Czas transmisji i kalendarz uwzględniają strefę Warszawy",()=>{
  const time=new Date("2026-12-13T23:30:00Z");
  assert.equal(dayInWarsaw(time),"2026-12-14");
  assert.equal(daysAgo(6,"2026-01-03"),"2025-12-28");
  const stream={videoLink:"video",startDateTime:"2026-12-14T00:00:00"};
  assert.equal(isBroadcast(stream,time),true);
  assert.equal(isBroadcast({...stream,endDateTime:"2026-12-14T00:29:00"},time),false);
  assert.equal(isBroadcast({...stream,startDateTime:"2026-12-14T10:00:00"},time),false);
  assert.equal(isBroadcast({...stream,videoLink:""},time),false);
  assert.equal(isBroadcast({...stream,startDateTime:"2026-12-13T10:00:00"},time),false);
});
test("Okręg można znaleźć bez polskich znaków",()=>{
  assert.equal(findDistricts("swarzedz")[0]?.id,39);
  assert.equal(findDistricts("powiat poznański")[0]?.id,39);
  assert.equal(findDistricts("").length,41);
});
test("Kompas filtruje tematy i brak głosu, a dla klubów pomija remisy",()=>{
  const data=[{title:"Projekt",href:"/test",topics:["Zdrowie"],mine:"ZA",ballots:["ZA","PRZECIW","NIEOBECNY"].map((vote,id)=>({id,vote,name:"P"+id,club:"X"}))}];
  assert.deepEqual(compareVotes(data).map(e=>e.rate),[100,0]);
  assert.equal(compareVotes(data,"Zdrowie",true).length,0);
  assert.equal(compareVotes(data,"Inne").length,0);
  assert.equal(compareVotes([{...data[0],mine:"WSTRZYMAL_SIE"}]).length,0);
});
test("Analiza akceptuje tylko istniejący fragment właściwej strony i druku",()=>{
  const docs=[{number:"1",url:"https://example.test/1.pdf",truncated:false,pages:[{num:3,text:"Opłata wynosi  25 zł od lipca."}]}];
  const entry={section:"projekt",source:0,page:3,quote:"Opłata wynosi 25 zł",text:"Opłata wyniesie 25 zł."};
  const items=citedItems([entry,{...entry,page:1},{...entry,source:1},{...entry,quote:"Opłata wynosi 35 zł"},{...entry,section:"za"}],docs,"zasady");
  assert.equal(items.length,1);
  assert.equal(items[0].url,"https://example.test/1.pdf#page=3");
  assert.deepEqual(citedItems([{...entry,section:"wczesniej"}],docs,"wersje"),[]);
});
test("Schemat sali ma 460 oddzielnych miejsc",()=>{
  assert.equal(positions.length,460);
  assert.equal(new Set(positions.map(p=>JSON.stringify(p))).size,460);
});

test("Niepełne i sprzeczne wyniki nie rozstrzygają głosowania",()=>{
  for (const data of [{abstain:undefined},{majorityVotes:0},{notParticipating:1},{totalVoted:459},{no:-1}]){
    assert.equal(votingThreshold({...counts,majorityType:"ABSOLUTE_MAJORITY",...data}),null);
  }
  assert.equal(voteKind({tytul:"Wniosek o odrzucenie poprawki nr 2",temat:null}),"Poprawka lub wniosek");
});

test("Etap uwzględnia decyzję izby i powrót z Senatu",()=>{
  assert.equal(processStage({passed:true,stages:[{stageName:"III czytanie na posiedzeniu Sejmu"}]}),"uchwalona");
  assert.equal(processStage({passed:true,stages:[{stageType:"SenatePosition"}]}),"senat");
  assert.equal(processStage({stages:[{stageType:"SenatePositionConsideration"}]}),"sejm");
  assert.equal(processStage({stages:[{stageName:"Odmowa podpisania ustawy"}]}),"weto");
  assert.equal(processStage({stages:[{stageName:"Sprawozdanie komisji",comment:"Debata o tym, czy możliwe jest weto"}]}),"komisje");
  assert.equal(getStageLabel(null),"Etap niepotwierdzony");
});

const event=(votingNumber:number,vote:string,sitting=1)=>({date:"2026-01-02",sitting,votingNumber,vote,title:"Dopłaty do żywności"});
test("Porównywarka dopasowuje głosy po posiedzeniu i numerze, pomija braki",()=>{
  const a=[event(2,"YES"),event(1,"YES"),event(3,"NO"),event(1,"NO",2)];
  const b=[event(1,"YES"),event(2,"ABSTAIN"),event(3,"ABSENT")];
  const result=compareRecords([a,b],"zywnosci");
  assert.deepEqual(result.rows.map(r=>r.key),["2/1","1/3","1/2","1/1"]);
  assert.equal(result.same,1);
  assert.equal(result.total,2);
  assert.equal(result.rate,50);
  assert.equal(compareRecords([a,b],"",2).rate,null);
  assert.equal(compareRecords([a,b],"1/2").rate,0);
  assert.equal(compareRecords([a,b,[]]).total,0);
});

test("Historia nie urywa się na 60 głosowaniach, profil liczy ostatnie 20",()=>{
  const list=Array.from({length:1100},(_,i)=>event(i+1,i%2?"YES":"ABSENT"));
  assert.equal(compareRecords([list,list]).rows.length,1100);
  assert.equal(recentParticipation(list).present,10);
  assert.equal(recentParticipation(list).known.length,20);
});

test("Kompas odrzuca powtórzone sprawy i sprzeczne głosy tej samej osoby",()=>{
  const ballot={id:1,name:"A",club:"X",vote:"ZA"};
  const row={title:"Projekt",href:"/x",topics:[],mine:"ZA",ballots:[ballot,ballot]};
  assert.equal(compareVotes([row,row])[0].votes.length,1);
  assert.deepEqual(compareVotes([{...row,ballots:[ballot,{...ballot,vote:"PRZECIW"}]}]),[]);
});

test("Porównanie druków nie przyjmuje obcego dokumentu ani odwróconej pary",()=>{
  const list=["8","20","35-A"];
  assert.deepEqual(documentPair(list,["8","35-A"]),["8","35-A"]);
  assert.deepEqual(documentPair(list,undefined),["20","35-A"]);
  for(const pair of [["20","20"],["35-A","8"],["8","100"],[],null])assert.equal(documentPair(list,pair),null);
});

test("Cytowane porównanie wymaga dwóch źródeł i usuwa powtórzenia",()=>{
  const pages=[{num:1,text:"Przykładowy fragment testowy."}];
  const docs=["1","2"].map(number=>({number,url:"https://example.test/"+number,truncated:false,pages}));
  const first={section:"wczesniej",text:"A",source:0,page:1,quote:pages[0].text};
  const second={...first,section:"pozniej",source:1};
  assert.equal(citedItems([first,first,second],docs,"wersje").length,2);
  assert.equal(citedItems([first,{...second,source:0}],docs,"wersje").length,0);
});

test("Monitor stosuje polskie znaki, jeden alert na etap i pomija przyszłe daty",()=>{
  const bill={title:"Świadczenie dla rodzin",subtitle:"Druk",stage:"sejm",href:"/ustawy/7",date:"2026-05-04"};
  const match=(stage:string,date=bill.date)=>matchingBills([{...bill,stage,date}],["swiadczenie","rodzin"],bill.date);
  assert.equal(match("sejm").length,1);
  assert.notEqual(match("sejm")[0].key,match("senat")[0].key);
  assert.equal(match("sejm","2026-05-05").length,0);
});
