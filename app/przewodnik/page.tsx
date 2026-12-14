import Link from "next/link";
import {Glossary} from "@/components/glossary";
import JakPowstajeUstawa from "@/components/jak-powstaje-ustawa";
export default function Guide(){
 return <div className="page"><p className="overline">Przewodnik obywatela</p><h1>Jak czytać Sejm?</h1>
   <JakPowstajeUstawa/><Glossary/>
   <section className="panel stack"><h2>Skąd pochodzą dane?</h2>
    <p>SejmON jest niezależnym projektem. Łączymy publiczne dane X kadencji z zapisanymi kopiami. Synchronizacja może być opóźniona. Sprawdzaj daty przy drukach, profilach i głosowaniach.</p>
    <div className="hrow"><a className="link" href="https://api.sejm.gov.pl/">API Sejmu ↗</a><a className="link" href="https://eli.gov.pl/">Dziennik Ustaw ↗</a><a className="link" href="https://www.senat.gov.pl/gfx/senat/userfiles/_public/senatrp/noty2025/04.pdf">Procedura legislacyjna ↗</a></div>
    <p>Opisy AI i przypisane tematy mogą zawierać błędy. Wskaźnik budżetu przytacza fragment streszczenia, gdy wykryje wzmiankę o zmianie kosztów lub dochodów. Nie wylicza Twoich wydatków.</p>
   </section>
   <section id="metody" className="stack"><h2>Jak liczymy?</h2>
    {[
     ["Temat dnia i popularność","Wybór tematu uwzględnia porządek obrad, etap prac, liczbę obserwujących i dostępność streszczenia. Popularność to liczba obserwujących w SejmON. Sonda pokazuje opinie uczestników aplikacji i nie jest reprezentatywnym badaniem."],
     ["Wynik głosowania","Najpierw odczytujemy próg liczbowy Sejmu. Kiedy go brakuje, stosujemy rozpoznany rodzaj większości. Przy braku danych lub głosowaniu nad listą nie orzekamy wyniku. „Za” odnosi się do treści głosowanego wniosku, którym może być też odrzucenie projektu."],
     ["Frekwencja i zgodność","Frekwencja dotyczy udziału w głosowaniach. Zgodność porównuje dostępne głosy posła z najczęstszym głosem jego klubu w danym głosowaniu. Pomijamy remisy i brak głosu. Sam wynik nie ocenia jakości pracy."],
     ["Mój kompas","W rundzie bez konta wybieramy do 8 projektów z 150 ostatnio zapisanych głosowań. W sondach z maksymalnie 150 ostatnich opinii rozpatrujemy do 40 najnowszych odpowiedzi za lub przeciw. Wymagamy jednego rozpoznanego głosowania nad całością projektu. Pomijamy głosowania, gdy sumy głosów imiennych nie zgadzają się z wynikiem. Zgodność to liczba identycznych odpowiedzi podzielona przez liczbę porównywalnych głosów. Wstrzymanie posła oznacza różnicę, brak głosu pomijamy. Dla klubu bierzemy najczęstszą odpowiedź, pomijając remisy. Projekty mogły zmieniać się po oddaniu opinii."],
     ["Prywatność","Zapisane strony, tematy, okręg i ustawienia pozostają w tej przeglądarce. Obserwacje i sondy są powiązane z kontem. Powiadomienia wymagają otwartej aplikacji. Dane dodatkowe w profilu możesz pominąć."]
    ].map(([label,text])=><details className="panel" id={label==="Mój kompas"?"kompas":undefined} open={label==="Mój kompas"} key={label}><summary>{label}</summary><p>{text}</p></details>)}
   </section>
   <div className="hrow"><Link href="/senat" className="action">Senat</Link><Link href="/obietnice" className="action">Obietnice</Link><Link href="/zglos?path=/przewodnik" className="action">Zgłoś błąd</Link></div>
 </div>
}
