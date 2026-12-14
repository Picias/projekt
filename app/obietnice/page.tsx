import {normalize} from "@/lib/civic";
import {SejmTabs} from "@/components/bottom-nav";
import {news} from "@/lib/feed";
import {BillMonitor,TrackPhrase} from "@/components/monitor";
import {Retry} from "@/components/actions";
import Link from "next/link";

const promises=[
  {party:"Koalicja Obywatelska",title:"Siedziba Ministerstwa Przemysłu na Śląsku",check:"Uruchomienie resortu z siedzibą na Śląsku.",result:"1 marca 2024 r. resort rozpoczął działalność w Katowicach. Ocena dotyczy momentu otwarcia.",state:"Kryterium spełnione",pledge:"https://100konkretow.pl/przedsiebiorcy/",proof:"https://www.gov.pl/web/aktywa-panstwowe/ministerstwo-przemyslu-rozpoczelo-swoja-dzialalnosc-w-katowicach",source:"Ministerstwo Aktywów Państwowych",query:"przemysłu"},
  {party:"Koalicja Obywatelska",title:"Obniżka VAT na usługi kosmetyczne",check:"Wprowadzenie stawki 8% dla usług kosmetycznych. Sprawdzamy wdrożony zakres.",result:"Od 1 kwietnia 2024 r. obniżono stawkę dla usług wskazanych w wykazie. Zakres zależy od klasyfikacji usługi.",state:"Wdrożono w określonym zakresie",pledge:"https://100konkretow.pl/przedsiebiorcy/",proof:"https://www.kis.gov.pl/c/document_library/get_file?groupId=6609173&uuid=fc7a5451-1f01-4f2d-806a-b748f2c2ebdb#page=1",source:"Krajowa Informacja Skarbowa",query:"podatku od towarów i usług"},
  {party:"Koalicja Obywatelska",title:"Publiczne finansowanie in vitro",check:"Uruchomienie programu z rocznym budżetem co najmniej 500 mln zł.",result:"Ministerstwo Zdrowia podaje, że program ruszył 1 czerwca 2024 r. i przewiduje minimum 500 mln zł rocznie. Ocena dotyczy uruchomienia programu, bez oceny jego trwałości i wydatków w kolejnych latach.",state:"Kryterium spełnione",pledge:"https://100konkretow.pl/wp-content/uploads/2023/09/100konkretow.pdf#page=6",proof:"https://www.gov.pl/web/zdrowie/in-vitro",source:"Ministerstwo Zdrowia",query:"in vitro"},
  {party:"Lewica · program SLD",title:"Łączenie świadczeń po śmierci małżonka",check:"Możliwość zachowania własnego świadczenia i uzyskania 50% świadczenia po zmarłym.",result:"W opisie ZUS łączenie świadczeń od lipca 2025 r. obejmuje 15% drugiego świadczenia. To niższy udział i inna podstawa niż w przytoczonym programie.",state:"Częściowo",pledge:"https://lewica.org.pl/images/dokumenty/SLD_program_Przywrocimy_Normalnosc.pdf#page=16",proof:"https://www.zus.pl/documents/10182/167561/Ulotka_Renta%2Bwdowia.pdf/04c8ec37-db87-1bcf-8493-0b2a891b1589?t=1733486868260#page=3",source:"Informator ZUS",query:"rentach"},
  {party:"Prawo i Sprawiedliwość · IX kadencja",title:"Podwyższenie 500+ do 800 zł",check:"Zmiana kwoty świadczenia wychowawczego od stycznia 2024 r.",result:"Ustawa z 7 lipca 2023 r. przewidziała zmianę kwoty do 800 zł od 1 stycznia 2024 r. Podlinkowana deklaracja z 29 lipca dotyczyła terminu wdrożenia po uchwaleniu ustawy.",state:"Kryterium spełnione",pledge:"https://pis.org.pl/prawo-i-sprawiedliwosc-dotrzymuje-slowa/",proof:"https://eli.gov.pl/api/acts/DU/2023/1565/text.html",source:"Dz.U. 2023 poz. 1565",query:"wychowywaniu dzieci"}
];
export default async function Promises({searchParams}:{searchParams:Promise<{q?:string;status?:string}>}){
 const params=await searchParams;
 const q=typeof params.q==="string"?params.q.slice(0,100):"";
 const status=typeof params.status==="string"?params.status:"";
 const visible=promises.filter(p=>(!status||status===p.state)&&normalize(p.party+" "+p.title+" "+p.query).includes(normalize(q)));
 const {bills,today,failed}=await news();
 return <div className="page"><SejmTabs/><p className="overline">Pilotaż · archiwum deklaracji</p>
  <h1>Od deklaracji do decyzji</h1>
  <p className="muted">Wybrane przykłady z różnych lat. Zestawienie ma charakter pilotażowy i nie obejmuje wszystkich ugrupowań ani terminowości realizacji. Porównujemy treść deklaracji z udokumentowanym zdarzeniem. Nie przypisujemy autorstwa ani zasług.</p>
  <BillMonitor bills={bills} today={today}/>
  {failed&&<Retry>Nie wszystkie dane do monitorowania są dostępne.</Retry>}
  <details className="panel"><summary>Jak oceniamy?</summary><p className="mt-3">Pełna zgodność z podanym kryterium oznacza jego spełnienie. Częściowa oznacza wdrożenie tylko części warunków. Brak dowodu oznaczamy jako „Brak danych”. Sprawdzamy wskazany moment wdrożenia. Zestawienie aktualizujemy ręcznie i nie wyliczamy rankingu partii.</p></details>
  <form className="panel stack"><label>Szukaj w deklaracjach<input name="q" defaultValue={q} className="field" placeholder="Temat lub ugrupowanie"/></label>
    <select aria-label="Status deklaracji" name="status" defaultValue={status} className="field"><option value="">Wszystkie oceny</option>{[...new Set(promises.map(p=>p.state))].map(s=><option key={s}>{s}</option>)}</select>
    <div className="hrow"><button className="primary">Filtruj deklaracje</button><Link className="link" href="/obietnice">Wyczyść</Link></div></form>
  <h2>Wyniki · {visible.length} z {promises.length}</h2>
  {visible.map(p=><article className="panel stack" key={p.party}>
   <p className="overline">{p.party}</p><h2>{p.title}</h2><p>{p.check}</p>
   <b>{p.state}</b><p className="muted">{p.result}</p>
   <div className="hrow"><a className="action" href={p.pledge}>Deklaracja ↗</a><a className="action" href={p.proof}>{p.source} ↗</a></div>
   <TrackPhrase phrase={p.query}/>
   <Link href={"/szukaj?q="+encodeURIComponent(p.query)} className="link">Szukaj w X kadencji →</Link>
  </article>)}
  <Link href="/zglos?path=/obietnice" className="link">Zgłoś korektę lub dodaj źródło</Link>
 </div>
}
