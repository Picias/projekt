import {SejmTabs} from "@/components/bottom-nav";
import {news} from "@/lib/feed";
import {BillMonitor,TrackPhrase} from "@/components/monitor";
import {Retry} from "@/components/actions";
import Link from "next/link";

const promises=[
  {party:"Koalicja Obywatelska",title:"Publiczne finansowanie in vitro",check:"Uruchomienie programu z rocznym budżetem co najmniej 500 mln zł.",result:"Ministerstwo Zdrowia podaje, że program ruszył 1 czerwca 2024 r. i przewiduje minimum 500 mln zł rocznie. Ocena dotyczy uruchomienia programu, bez oceny jego trwałości i wydatków w kolejnych latach.",state:"Kryterium spełnione",pledge:"https://100konkretow.pl/wp-content/uploads/2023/09/100konkretow.pdf#page=6",proof:"https://www.gov.pl/web/zdrowie/in-vitro",source:"Ministerstwo Zdrowia",query:"in vitro"},
  {party:"Lewica · program SLD",title:"Łączenie świadczeń po śmierci małżonka",check:"Możliwość zachowania własnego świadczenia i uzyskania 50% świadczenia po zmarłym.",result:"W opisie ZUS łączenie świadczeń od lipca 2025 r. obejmuje 15% drugiego świadczenia. To niższy udział i inna podstawa niż w przytoczonym programie.",state:"Częściowo",pledge:"https://lewica.org.pl/images/dokumenty/SLD_program_Przywrocimy_Normalnosc.pdf#page=16",proof:"https://www.zus.pl/documents/10182/167561/Ulotka_Renta%2Bwdowia.pdf/04c8ec37-db87-1bcf-8493-0b2a891b1589?t=1733486868260#page=3",source:"Informator ZUS",query:"rentach"},
  {party:"Prawo i Sprawiedliwość · IX kadencja",title:"Podwyższenie 500+ do 800 zł",check:"Zmiana kwoty świadczenia wychowawczego od stycznia 2024 r.",result:"Ustawa z 7 lipca 2023 r. przewidziała zmianę kwoty do 800 zł od 1 stycznia 2024 r. Podlinkowana deklaracja z 29 lipca dotyczyła terminu wdrożenia po uchwaleniu ustawy.",state:"Kryterium spełnione",pledge:"https://pis.org.pl/prawo-i-sprawiedliwosc-dotrzymuje-slowa/",proof:"https://eli.gov.pl/api/acts/DU/2023/1565/text.html",source:"Dz.U. 2023 poz. 1565",query:"wychowywaniu dzieci"}
];
export default async function Promises(){
 const {bills,today,failed}=await news();
 return <div className="page"><SejmTabs/><p className="overline">Pilotaż · archiwum deklaracji</p>
  <h1>Od deklaracji do decyzji</h1>
  <p className="muted">Trzy przykłady z różnych lat, wybrane ze względu na mierzalną kwotę lub próg. Porównujemy treść deklaracji z udokumentowanym zdarzeniem. Nie przypisujemy autorstwa ani zasług.</p>
  <BillMonitor bills={bills} today={today}/>
  {failed&&<Retry>Nie wszystkie dane do monitorowania są dostępne.</Retry>}
  <details className="panel"><summary>Jak oceniamy?</summary><p className="mt-3">Pełna zgodność z podanym kryterium oznacza jego spełnienie. Częściowa oznacza wdrożenie tylko części warunków. Brak dowodu oznaczamy jako „Brak danych”. Sprawdzamy wskazany moment wdrożenia. Zestawienie aktualizujemy ręcznie i nie wyliczamy rankingu partii.</p></details>
  {promises.map(p=><article className="panel stack" key={p.party}>
   <p className="overline">{p.party}</p><h2>{p.title}</h2><p>{p.check}</p>
   <b>{p.state}</b><p className="muted">{p.result}</p>
   <div className="hrow"><a className="action" href={p.pledge}>Deklaracja ↗</a><a className="action" href={p.proof}>{p.source} ↗</a></div>
   <TrackPhrase phrase={p.query}/>
   <Link href={"/szukaj?q="+encodeURIComponent(p.query)} className="link">Szukaj w X kadencji →</Link>
  </article>)}
  <Link href="/zglos?path=/obietnice" className="link">Zgłoś korektę lub dodaj źródło</Link>
 </div>
}
