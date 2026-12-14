import {mainPrintPdf} from "../lib/print-pdf";
import {checkedSummary,getBrief} from "../lib/briefs";
import {completeBallots} from "../lib/compass";
import {documentKind,isBill,matchesDocument,publicDescription,topicName} from "../lib/documents";
import {dilemmas,valuesResult} from "../lib/values";
import {simulate,outliers} from "../lib/lab";
import {stageFor,groupByAct,matchesAct,entrySource} from "../lib/process";
import {unchangedReport} from "../lib/evidence";
import {voteMeaning} from "../lib/civic";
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
import {documentPair,citedItems,sourcePassages,evidenceFromPassages,matchingPassages} from "../lib/evidence";
import {compareVotes} from "../lib/compass";
import {positions} from "../components/hall";
import type {Glosowanie} from "../lib/glosowania";

const counts={yes:210,no:190,abstain:60};
test("Numer fragmentu wskazuje dokładny tekst z PDF i właściwą stronę",()=>{
  const docs=[{number:"2126",url:"https://example.test/2126.pdf",truncated:false,pages:[{num:3,text:"Projekt ustawy dotyczy referendum lokalnego. ".repeat(12)}]}];
  const passages=sourcePassages(docs);
  assert.ok(passages.length>1);
  const item={id:1,section:"odpowiedz",text:"Opis projektu.",quote:"wymyślony cytat",page:14};
  const answer=evidenceFromPassages([item,{...item,id:500}],docs,"pytanie",passages);
  assert.equal(answer.length,1);
  assert.equal(answer[0].quote,passages[0].quote);
  assert.equal(answer[0].page,3);
  assert.equal(matchingPassages("Jakiego referendum lokalnego dotyczy druk?",docs,passages)[0].page,3);
  assert.deepEqual(matchingPassages("Czy zmienią się podatki?",docs,passages),[]);
});
test("Etap końcowy z rozstrzygnięciem odróżnia odrzucenie od samego wniosku",()=>{
  assert.equal(processStage({stages:[{stageType:"End",stageName:"Odrzucono"}]}),"odrzucona");
  assert.notEqual(processStage({stages:[{stageType:"Voting",stageName:"Odrzucono"}]}),"odrzucona");
  assert.equal(processStage({stages:[{stageType:"SenatePosition",children:[{stageType:"Referral"}]},{stageType:"End",stageName:"Uchwalono"}]}),"sejm");
});
test("Zamrażarka przesuwa granicę o północy w Polsce",()=>{
  assert.equal(freezerCutoffIsoDate(new Date("2026-06-30T21:59:59Z")), "2026-01-01");
  assert.equal(freezerCutoffIsoDate(new Date("2026-06-30T22:00:00Z")), "2026-01-02");
});
test("Korekta ELI dotyczy tylko błędnej pary druku i publikacji",()=>{
  assert.equal(eliId({ELI:"DU/2023/2778"},"127"),"DU/2023/2777");
  assert.equal(eliId({displayAddress:"Dz.U. 2025 poz. 475"},"2245"),"DU/2026/475");
  assert.equal(eliId({ELI:"DU/2023/2778"},"128"),"DU/2023/2778");
  assert.equal(eliId({ELI:"DU/2026/475"},"2245"),"DU/2026/475");
  const id="DU/2026/475";
  assert.equal(matchesAct(id,{type:"Ustawa",ELI:id}),true);
  assert.equal(matchesAct(id,{type:"Rozporządzenie",ELI:id}),false);
  assert.equal(matchesAct(id,{type:"Ustawa",ELI:"DU/2025/475"}),false);
  assert.equal(entrySource("DU/2024/1688")?.date,"2025-10-12");
  assert.equal(entrySource("DU/2025/1446")?.date,"2025-11-06");
  assert.equal(entrySource("DU/2026/475"),undefined);
});
test("Kalendarz łączy druki tej samej ustawy i zachowuje osobne pozycje bez ELI",()=>{
  const rows=["DU/2026/1",null,"DU/2026/1","DU/2026/2",null].map((eli,id)=>({eli,id}));
  assert.deepEqual(groupByAct(rows).map(group=>group.map(r=>r.id)),[[0,2],[1],[3],[4]]);
});
test("Analiza nie uznaje wady poprzednich przepisów za zastrzeżenie do projektu",()=>{
  const pages=["Odesłanie do nieobowiązującego przepisu skutkuje luką w prawie.","Komisja nie zgłasza zastrzeżeń do projektu.","Komisja zgłasza zastrzeżenia do projektu z powodu kosztów."].map((text,num)=>({text,num:num+1}));
  const docs=[{number:"2126",url:"https://example.test/2126.pdf",truncated:false,pages}];
  const passages=sourcePassages(docs);
  const raw=passages.map(p=>({id:p.id,section:"przeciw",text:p.quote}));
  assert.deepEqual(evidenceFromPassages(raw,docs,"argumenty",passages).map(i=>i.page),[3]);
  const [accepted]=evidenceFromPassages([{id:3,section:"przeciw",text:"Dopisek modelu."}],docs,"argumenty",passages);
  assert.equal(accepted.text,pages[2].text);
});
test("Sprawozdanie bez poprawek wymaga wskazania konkretnego druku",()=>{
  const text="Komisja wnosi: Wysoki Sejm uchwalić raczy projekt ustawy z druku nr 2126 bez poprawek.";
  const report={number:"3277",url:"https://example.test/3277.pdf",truncated:false,pages:[{num:1,text}]};
  const first={...report,number:"2126"};
  assert.equal(unchangedReport([first,report])?.url,report.url+"#page=1");
  assert.equal(unchangedReport([{...first,number:"212"},report]),null);
  assert.equal(unchangedReport([first,{...report,truncated:true}]),null);
  assert.equal(unchangedReport([first,{...report,pages:[{num:1,text:text.replace("bez poprawek","z poprawkami")}]}]),null);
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


test("Krótki temat 71/145 rozpoznaje projekt ustawy po punkcie porządku obrad",()=>{
 const agenda={tytul:"Pkt. 5 Sprawozdanie Komisji o poselskim projekcie ustawy zmieniającej ustawę o zmianie ustawy o ochronie zabytków (druki nr 3413 i 3442) - trzecie czytanie",temat:"głosowanie nad całością projektu."};
 assert.equal(voteKind(agenda),"Całość ustawy");
 for(const tytul of ["Wybrany projekt","Poselski projekt uchwały","O projektach ustaw","O projekcie ustawy i projekcie ustawy","Sprawozdanie o projekcie uchwały"]){
   assert.equal(voteKind({...agenda,tytul}),"Inne głosowanie");
 }
 assert.equal(voteKind({...agenda,temat:"poprawka 3"}),"Poprawka lub wniosek");
 assert.equal(voteKind({...agenda,temat:"wnioski mniejszości nr 2, 4 i 6"}),"Poprawka lub wniosek");
 assert.doesNotMatch(voteMeaning("Całość ustawy",true),/odrzuc/);
 assert.match(voteMeaning("Wniosek o odrzucenie",true),/odrzucenia/);
});
test("Dodatkowe druki nie dostają osobnej sondy",()=>{
 assert.equal(documentKind("Sprawozdanie Komisji o projekcie ustawy"),"Sprawozdanie");
 assert.equal(isBill("Dodatkowe sprawozdanie komisji. Projekt ustawy"),false);
 assert.equal(isBill("Autopoprawka do projektu ustawy"),false);
 assert.equal(isBill("Poselski projekt uchwały w sprawie ustawy"),false);
 assert.equal(isBill("Przedstawiony przez Prezydenta RP projekt ustawy o podatku"),true);
});
test("Wyszukiwanie odróżnia druk od nazwy świadczenia",()=>{
 assert.ok(matchesDocument("O świadczeniach zdrowotnych","3000","swiadczenia"));
 assert.ok(matchesDocument("O świadczeniach zdrowotnych","3000","świadczenia"));
 assert.ok(matchesDocument("O świadczeniu wychowawczym","32","800+"));
 assert.ok(!matchesDocument("Kodeks karny","2800","800+"));
 assert.ok(!matchesDocument("Kodeks karny","2800","druk nr 800"));
 assert.ok(matchesDocument("Kodeks karny","800","druk nr 800"));
});
test("Opis publiczny, nazwa i etap z procesu",()=>{
 assert.equal(publicDescription("  <p>projekt dotyczy   mediacji</p>"),"Projekt dotyczy mediacji");
 assert.equal(topicName("Rządowy projekt ustawy o mediatorach sądowych"),"Mediacje sądowe i rejestr mediatorów");
 assert.equal(stageFor(null,"komisje"),"komisje");
 assert.equal(stageFor({stages:[{stageName:"Przekazano Prezydentowi"}]},"sejm"),"prezydent");
});
test("Równy udział tematów i zmienna kolejność odpowiedzi",()=>{
 assert.equal(dilemmas.length,20);
 for(let i=0;i<5;i++){
 const selected=dilemmas.filter(d=>d.axis===i);
 assert.equal(selected.length,4);
 assert.equal(selected.filter(d=>d.reverse).length,2);
 }
});
test("Wagi, neutralność, brak odpowiedzi i mała próba w profilu",()=>{
 const left={important:false,vote:-1} as const,right={important:false,vote:1} as const;
 assert.equal(valuesResult({0:left,5:{important:true,vote:null}})[0].position,null);
 assert.equal(valuesResult({0:left,5:right})[0].position,50);
 assert.equal(valuesResult({0:left,5:{...right,important:true}})[0].position,67);
 assert.equal(valuesResult({0:left,5:{vote:0,important:false}})[0].position,25);
});
test("Symulator zachowuje frekwencję i przelicza progi",()=>{
 const votes=Array.from({length:460},(_,MP)=>({MP,club:MP<150?"A":"B",vote:MP<160?"YES":MP<290?"NO":MP<310?"ABSTAIN":"ABSENT"}));
 const base=simulate(votes,{},"SIMPLE_MAJORITY");
 assert.equal(base.passed,true);
 const next=simulate(votes,{A:"NO"},"SIMPLE_MAJORITY");
 assert.equal(next.passed,false);
 assert.equal(next.yes+next.no+next.abstain,310);
 assert.equal(simulate(votes,{B:"YES"},"ABSOLUTE_MAJORITY").threshold,156);
 assert.equal(simulate(votes,{},"UNKNOWN").passed,null);
 assert.equal(votes[0].vote,"YES");
});
test("Rozbieżności wymagają ponad połowy głosów w klubie",()=>{
 const group=(votes:string[],club="K")=>votes.map((vote,MP)=>({MP,vote,club}));
 assert.deepEqual(outliers(group(["NO","YES","YES","ABSTAIN"])),[]);
 assert.deepEqual(outliers(group(["YES","NO","NO"],"niez.")),[]);
 assert.equal(outliers(group(["NO","YES","YES","ABSENT"]))[0].different.length,1);
});

test("Budżet – wybór głównego dokumentu zamiast pierwszego załącznika",()=>{
  const main="3150-ustawa i załączniki do ustawy.pdf";
  const attachments=["3150-ustawa.docx","3150-trzyletni plan limitu mianowań urzędników.pdf","3150-uzasadnienie.pdf",main];
  assert.equal(mainPrintPdf({number:"3150",attachments}),main);
  assert.equal(mainPrintPdf({number:"3150",attachments:attachments.slice(0,3)}),null);
  assert.equal(mainPrintPdf({number:"3150",attachments:[...attachments,"3150.pdf"]}),"3150.pdf");
});
test("Skrót wiążemy z tytułem i numerem druku, wadliwe stare streszczenie jest pomijane",()=>{
  const bill={numer_druku:"3150",tytul_oficjalny:"Rządowy projekt ustawy budżetowej na rok 2027",ai_w_skrocie:"Państwo utrzyma **500 mianowań** rocznie."};
  assert.match(getBrief(bill)?.summary||"",/dochodów i wydatków/);
  assert.equal(getBrief({...bill,tytul_oficjalny:"Inna sprawa"}),null);
  assert.equal(checkedSummary(bill).ai_w_skrocie,null);
  assert.equal(checkedSummary({...bill,ai_w_skrocie:"Plan dochodów"}).ai_w_skrocie,"Plan dochodów");
});
test("Niepełna lista imienna i duplikaty nie zasilają kompasu",()=>{
  const v={za:233,przeciw:195,wstrzymalo_sie:6};
  const votes=Array.from({length:434},(_,id)=>({id,name:"Poseł "+id,club:null,vote:id<233?"ZA":id<428?"PRZECIW":"WSTRZYMAL_SIE"}));
  assert.equal(completeBallots(v,votes),true);
  assert.equal(completeBallots(v,votes.slice(1)),false);
  assert.equal(completeBallots(v,[votes[1],...votes.slice(1)]),false);
  assert.equal(completeBallots({...v,za:232},votes),false);
});
