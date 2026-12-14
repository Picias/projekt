import type {Ustawa,UstawaAiSummary} from "./ustawa";

// X kadencja. Skróty opisują pierwotne propozycje, a nie skutki głosowania.
// Źródło każdego wpisu: api.sejm.gov.pl/sejm/term10/processes/{numer_druku}
// Dla budżetu wykorzystujemy wyłącznie tytuł i wykaz załączników do druku.
type Brief = {match: RegExp; title:string; summary:string};
const briefs: Record<string, Brief> = {
  "3413": {
    match: /ochronie zabytków/i, title:"Poszukiwanie zabytków z wykrywaczem",
    summary:"Wojewódzki konserwator zabytków mógłby sprzeciwić się zgłoszonym poszukiwaniom. Projekt precyzuje, gdzie nie wolno szukać i jak zgłaszać poszukiwania. Ogranicza też krąg osób uprawnionych do nagrody za znalezisko."
  },
  "3407": {
    match: /Polskiej Akademii Nauk/i, title:"Jak ma działać Polska Akademia Nauk?",
    summary:"Rząd proponuje zmianę zasad członkostwa w PAN i podziału zadań między jej władze. Projekt reguluje również pracę instytutów oraz prawa i obowiązki zatrudnionych w nich osób."
  },
  "3150": {
    match: /budżetowej na rok 2027/i, title:"Budżet państwa na 2027 rok",
    summary:"Rząd proponuje plan dochodów i wydatków państwa na 2027 rok. Szczegółowe kwoty znajdziesz w projekcie i załącznikach. Ostateczne liczby mogą się zmienić w trakcie prac."
  },
  "3295": {
    match: /produkcji półprzewodnikowych/i, title:"Publiczne pieniądze na fabryki chipów",
    summary:"Posłowie proponują, by państwo finansowało budowę i rozbudowę fabryk układów scalonych w Polsce. Chcą w ten sposób zwiększyć krajową produkcję chipów."
  },
  "2126": {
    match: /referendum lokalnym/i, title:"Jak zakwestionować wynik referendum lokalnego?",
    summary:"Senat proponuje poprawić odesłania do Kodeksu wyborczego. Chodzi o wskazanie, które przepisy stosować, gdy ktoś kwestionuje ważność lokalnego referendum."
  },
  "3038": {
    match: /Prawo ochrony środowiska/i, title:"Normy hałasu przy obiektach sportowych",
    summary:"Przy ustalaniu norm hałasu i zasad korzystania z obiektu urzędnicy mogliby uwzględnić jego znaczenie dla treningów i zawodów. Chodzi o obiekty szczególnie ważne dla sportu."
  },
  "3355": {
    match: /energetyki jądrowej/i, title:"Pozwolenia na budowę elektrowni jądrowych",
    summary:"Rząd proponuje uprościć uzyskiwanie pozwoleń i postępowania przed Państwową Agencją Atomistyki. Zmiany dotyczą też korzystania z nieruchomości przy budowie elektrowni."
  },
  "3035": {
    match: /Agencji Bezpieczeństwa Wewnętrznego/i, title:"Inwestycje na terenach zamkniętych i ochrona szefów służb",
    summary:"Posłowie chcą zwolnić część inwestycji na terenach zamkniętych służb z obowiązku publikowania informacji i niektórych formalności budowlanych. Do zadań służb doszłaby też ochrona ich szefów i wybranych pracowników."
  },
  "3004": {
    match: /Krajowym Rejestrze Sądowym/i, title:"Mniej formalności w KRS",
    summary:"Dane w Krajowym Rejestrze Sądowym miałyby się aktualizować automatycznie na podstawie rejestru PESEL. Zmieniłyby się też zasady składania sprawozdań finansowych i postępowania z nieaktywnymi firmami."
  },
  "3085": {
    match: /Prawo upadłościowe/i, title:"Spłata długów po ogłoszeniu upadłości",
    summary:"Projekt dotyczy konsumentów i osób prowadzących działalność gospodarczą. Ma uprościć etap, w którym osoba zadłużona spłaca część zobowiązań według planu ustalonego przez sąd."
  },
  "3267": {
    match: /pomocy państwa w wychowywaniu dzieci/i, title:"800+ bez corocznego wniosku",
    summary:"Rodzice i opiekunowie pobierający 800+ nie musieliby co roku składać kolejnego wniosku. Projekt przewiduje automatyczne odnowienie prawa do świadczenia na następny okres."
  },
  "3008": {
    match: /mediatorach sądowych/i, title:"Mediacje sądowe i rejestr mediatorów",
    summary:"Mediator pomaga stronom sporu wypracować porozumienie. Rząd proponuje utworzenie elektronicznego Krajowego Rejestru Mediatorów i wprowadzenie wspólnych standardów szkolenia."
  },
  "3003": {
    match: /środkach ograniczających/i, title:"Kogo można wpisać na listę sankcyjną?",
    summary:"Rząd proponuje, by manipulowanie informacjami wymierzone w bezpieczeństwo państwa mogło być podstawą wpisu na listę sankcyjną. Projekt określa też zadania urzędów oraz kary za naruszanie i obchodzenie sankcji."
  }
};

type Identity=Pick<Ustawa,"numer_druku"|"tytul_oficjalny">;
export function getBrief(item:Identity){
  const entry=briefs[item.numer_druku];
  return entry?.match?.test(item.tytul_oficjalny) ? entry : null;
}

// Starszy import 3150 streszczał poboczny plan mianowań zamiast projektu budżetu.
// Ignorujemy tę kopię bez kasowania danych i bez blokowania poprawionych streszczeń.
export function checkedSummary<T extends Identity & Partial<UstawaAiSummary>>(item:T):T{
  const text=(item.ai_w_skrocie??"").replaceAll("*","");
  if(item.numer_druku!=="3150" || !/500 mianowań/i.test(text) || /wydatk|dochod|deficyt/i.test(text))return item;
  return {...item,ai_w_skrocie:null,ai_kogo_dotyczy:null,ai_co_zmienia:null,ai_skad_pieniadze:null,tagi:null};
}
