"use client";
import {useState} from "react";
import {normalize} from "@/lib/civic";
const entries=[
 ["Druk sejmowy","Dokument z numerem, np. projekt ustawy lub sprawozdanie komisji. Jeden projekt może mieć kilka powiązanych druków."],
 ["Czytanie","Etap rozpatrywania projektu w Sejmie. W kolejnych czytaniach posłowie omawiają propozycję, pracę komisji i poprawki, a w trzecim głosują."],
 ["Komisja","Grupa posłów zajmująca się konkretnym obszarem, na przykład zdrowiem. Przedstawia Sejmowi wyniki prac nad projektem."],
 ["Poprawka","Propozycja zmiany części tekstu. Głos za poprawką nie przesądza o poparciu całej ustawy."],
 ["Interpelacja","Pisemne pytanie posła do członka rządu w ważnej sprawie publicznej."],
 ["Kworum","Minimalna liczba osób, które muszą być obecne, aby podjąć decyzję. Przy zwykłej ustawie w Sejmie to 230 posłów."],
 ["Większość zwykła","Więcej głosów za niż przeciw. Wstrzymanie się nie zwiększa liczby głosów przeciw."],
 ["Większość bezwzględna","Głosów za musi być więcej niż głosów przeciw i wstrzymujących się łącznie."],
 ["Weto","Prezydent odmawia podpisania ustawy i przekazuje ją Sejmowi do ponownego rozpatrzenia."],
 ["Ogłoszenie i wejście w życie","Po publikacji w Dzienniku Ustaw przepisy mogą jeszcze czekać na wskazany termin. Różne części jednej ustawy mogą mieć osobne daty."],
 ["Vacatio legis","Czas między ogłoszeniem aktu a wejściem przepisów w życie. Pozwala przygotować się do zmian."]
];
export function Glossary(){
 const [q,set]=useState("");
 const items=entries.filter(row=>normalize(row.join(" ")).includes(normalize(q)));
 return <section className="stack" id="slownik"><h2>Słownik</h2><input className="field" placeholder="Np. kworum" aria-label="Szukaj w słowniku" value={q} onChange={e=>set(e.target.value)}/>
 {items.length?items.map(([t,d])=><details key={t} className="panel"><summary>{t}</summary><p>{d}</p></details>):<p>Brak takiego hasła.</p>}</section>
}
