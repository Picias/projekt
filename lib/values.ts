export const axes=[
 ["Gospodarka","Usługi publiczne","Swoboda finansowa","podatki"],
 ["Samorząd","Wspólne standardy","Decyzje lokalne","samorząd"],
 ["Środowisko","Szybsza transformacja","Stopniowe zmiany","energii"],
 ["Cyfryzacja","Ochrona prywatności","Wygoda i dostępność","cyfrow"],
 ["Sprawy społeczne","Powszechny dostęp","Wsparcie celowane","świadczenia"]
] as const;
type Pair=[question:string,left:string,right:string,context:string];
const groups:Pair[][]=[
 [
 ["Na co przeznaczyć trwałą nadwyżkę w budżecie miasta?","Na dodatkowe połączenia autobusowe","Na niższe opłaty lokalne","Nowe połączenia poszerzą ofertę transportu. Niższe opłaty zostawią mieszkańcom większy wybór wydatków."],
 ["Jak wspierać rodziców małych dzieci przy tym samym budżecie?","Rozbudować sieć publicznych żłobków","Dać rodzicom ulgę na wybraną formę opieki","Sieć publiczna może pomóc tam, gdzie brakuje miejsc. Ulga pozwala dopasować opiekę do rodziny."],
 ["Jak finansować dostęp do obiektów sportowych?","Wyższa dopłata miasta i tańsze bilety","Niższa dopłata i większy udział użytkowników w kosztach","Dopłaty ułatwiają korzystanie z obiektów. Opłaty od użytkowników ograniczają obciążenie osób, które z nich nie korzystają."],
 ["Jak finansować szkolenia zawodowe?","Wspólny fundusz organizujący bezpłatne kursy","Niższe obciążenia dla osób kupujących kurs na własną rękę","Fundusz może negocjować ceny. Samodzielny wybór pozwala lepiej dobrać kurs do specjalizacji."]
 ],
 [
 ["Kto powinien ustalać zasady przyjmowania do żłobków?","Państwo według wspólnej listy kryteriów","Gminy według lokalnych potrzeb","Jednolite kryteria są przewidywalne przy przeprowadzce. Gminy mogą szybciej reagować na zmiany demograficzne."],
 ["Jak ustalać minimalną częstotliwość autobusów regionalnych?","Ustalić jeden standard ogólnopolski","Zostawić wybór regionom","Wspólne minimum chroni mniejsze miejscowości. Region może uwzględnić odległości i liczbę pasażerów."],
 ["Kto ma decydować o dodatkowych godzinach zajęć w szkołach?","Jedna siatka godzin w całym kraju","Szkoła po konsultacji z rodzicami i uczniami","Wspólna siatka ułatwia zmianę szkoły. Wybór lokalny pozwala dopasować zajęcia do uczniów."],
 ["Jak określać godziny otwarcia urzędów?","Jednolite godziny w całym kraju","Każda gmina ustala własne","Stały harmonogram ułatwia planowanie. Lokalny pozwala uwzględnić godziny pracy mieszkańców."]
 ],
 [
 ["W jakim tempie wymieniać stare źródła ciepła przy ograniczonym budżecie?","Szybciej, przy większym wkładzie własnym","Wolniej, z wyższą dopłatą na gospodarstwo","Wcześniejsza wymiana skraca czas emisji. Wyższe dopłaty mogą ułatwić udział mniej zamożnym rodzinom."],
 ["Jak wymieniać miejskie autobusy na bezemisyjne?","Wcześniej wycofać część sprawnych pojazdów","Wymieniać pojazdy po zakończeniu użytkowania","Szybszy zakup poprawia lokalną jakość powietrza wcześniej. Dłuższe użytkowanie wykorzystuje pozostałą wartość pojazdów."],
 ["Kiedy wprowadzać droższe, wielorazowe opakowania na imprezach miejskich?","Już w przyszłym sezonie","Etapami w ciągu kilku sezonów","Szybkie wdrożenie ogranicza jednorazowe odpady. Dłuższy okres daje dostawcom czas na dostosowanie."],
 ["Jak modernizować energetycznie budynki publiczne?","Przyspieszyć prace z pomocą kredytu","Rozłożyć remonty w czasie, finansując je z oszczędności","Kredyt pozwala wcześniej ograniczyć zużycie energii. Etapowanie zmniejsza potrzebę zadłużania się."]
 ],
 [
 ["Jak miejska aplikacja ma podpowiadać trasy?","Za każdym razem pytać o punkt startu","Za zgodą użytkownika pamiętać punkt startu","Ręczne wpisanie ogranicza utrwalanie danych. Zapamiętanie oszczędza czas przy kolejnych podróżach."],
 ["Co powinno być domyślną opcją przy składaniu kolejnego formularza?","Nowy pusty formularz","Automatyczne uzupełnienie danymi z profilu","Pusty formularz ogranicza ponowne wykorzystanie danych. Wypełniony upraszcza procedurę."],
 ["Jak obsługiwać powtarzające się zgłoszenia miejskie?","Osobny anonimowy numer dla każdej sprawy","Jedno konto z historią wszystkich zgłoszeń","Osobne numery utrudniają powiązanie spraw. Konto ułatwia śledzenie odpowiedzi."],
 ["Jak wykrywać problemy w publicznej aplikacji?","Opierać się na zgłoszeniach użytkowników","Za zgodą wysyłać automatyczne raporty diagnostyczne","Zgłoszenia dają kontrolę nad treścią. Automatyczne raporty mogą szybciej wskazać powtarzalny błąd."]
 ],
 [
 ["Jak rozdzielić budżet na szkolne obiady?","Mniejsza dopłata dla każdego ucznia","Pełne pokrycie kosztów dla uczniów z rodzin o niższych dochodach","Powszechność zmniejsza potrzebę sprawdzania sytuacji rodziny. Kryterium dochodowe pozwala skoncentrować środki."],
 ["Jak dofinansować bilety dla seniorów?","Jedna zniżka dla wszystkich seniorów","Wyższa zniżka dla seniorów z niską emeryturą","Wspólna zniżka jest prosta w obsłudze. Selektywna może mocniej odciążyć najniższe budżety."],
 ["Jak rozdzielić środki na sprzęt komputerowy dla uczniów?","Niewielki bon dla wszystkich","Pełne zestawy dla uczniów bez sprzętu","Bon daje wszystkim możliwość zakupu. Pełny zestaw rozwiązuje problem osób bez urządzenia."],
 ["Jak finansować bezpłatne porady w gminie?","Krótka konsultacja dla każdego mieszkańca","Dłuższa pomoc dla osób w trudnej sytuacji","Krótka konsultacja zwiększa zasięg. Koncentracja czasu na wybranych osobach pozwala lepiej poznać sprawę."]
 ]
];
export const dilemmas=Array.from({length:20},(_,i)=>{
 const axis=i%axes.length;
 const [question,left,right,context]=groups[axis][Math.floor(i/axes.length)];
 return {axis,question,left,right,context,reverse:i%2===1};
});
export type Answers=Record<number,{vote:-1|0|1|null;important:boolean}>;
export function valuesResult(answers:Answers) {
 return axes.map(([name,left,right,query],axis)=>{
  let score=0,weight=0,n=0;
  dilemmas.forEach((q,i)=>{
   const a=answers[i];
   if(q.axis!==axis||a?.vote==null)return;
   const w=a.important?2:1;
   score+=a.vote*w;
   weight+=w;
   n++;
  });
  return {name,left,right,query,n,position:n<2?null:Math.round(50+score/weight*50)};
 });
}
