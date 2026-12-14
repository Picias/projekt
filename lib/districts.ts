import {normalize} from "./civic";
// Granice X kadencji, PKW. Siedziba komisji nie wyznacza granicy okręgu.
export const pkw="https://wybory.gov.pl/sejmsenat2023/statics/PKW_OBWIESZCZENIA/uploaded_files/1692234911_obwieszczenie-o-okregach-wyborczych.pdf";
const districts=[
  "bolesławiecki, głogowski, jaworski, karkonoski, kamiennogórski, legnicki, lubański, lubiński, lwówecki, polkowicki, zgorzelecki, złotoryjski, Jelenia Góra, Legnica",
  "dzierżoniowski, kłodzki, świdnicki, wałbrzyski, ząbkowicki, Wałbrzych",
  "górowski, milicki, oleśnicki, oławski, strzeliński, średzki, trzebnicki, wołowski, wrocławski, Wrocław",
  "bydgoski, inowrocławski, mogileński, nakielski, sępoleński, świecki, tucholski, żniński, Bydgoszcz",
  "aleksandrowski, brodnicki, chełmiński, golubsko-dobrzyński, grudziądzki, lipnowski, radziejowski, rypiński, toruński, wąbrzeski, włocławski, Grudziądz, Toruń, Włocławek",
  "janowski, kraśnicki, lubartowski, lubelski, łęczyński, łukowski, opolski, puławski, rycki, świdnicki, Lublin",
  "bialski, biłgorajski, chełmski, hrubieszowski, krasnostawski, parczewski, radzyński, tomaszowski, włodawski, zamojski, Biała Podlaska, Chełm, Zamość",
  "Lubuskie, Zielona Góra, Gorzów Wielkopolski, gorzowski, krośnieński, międzyrzecki, nowosolski, słubicki, strzelecko-drezdenecki, sulęciński, świebodziński, zielonogórski, żagański, żarski, wschowski",
  "brzeziński, łódzki wschodni, Łódź",
  "bełchatowski, opoczyński, piotrkowski, radomszczański, rawski, skierniewicki, tomaszowski, Piotrków Trybunalski, Skierniewice",
  "kutnowski, łaski, łęczycki, łowicki, pabianicki, pajęczański, poddębicki, sieradzki, wieluński, wieruszowski, zduńskowolski, zgierski",
  "chrzanowski, myślenicki, oświęcimski, suski, wadowicki",
  "krakowski, miechowski, olkuski, Kraków",
  "gorlicki, limanowski, nowosądecki, nowotarski, tatrzański, Nowy Sącz",
  "bocheński, brzeski, dąbrowski, proszowicki, tarnowski, wielicki, Tarnów",
  "ciechanowski, gostyniński, mławski, płocki, płoński, przasnyski, sierpecki, sochaczewski, żuromiński, żyrardowski, Płock",
  "białobrzeski, grójecki, kozienicki, lipski, przysuski, radomski, szydłowiecki, zwoleński, Radom",
  "garwoliński, łosicki, makowski, miński, ostrołęcki, ostrowski, pułtuski, siedlecki, sokołowski, węgrowski, wyszkowski, Ostrołęka, Siedlce",
  "Warszawa",
  "grodziski, legionowski, nowodworski, otwocki, piaseczyński, pruszkowski, warszawski zachodni, wołomiński",
  "Opolskie, Opole, brzeski, głubczycki, kędzierzyńsko-kozielski, kluczborski, krapkowicki, namysłowski, nyski, oleski, opolski, prudnicki, strzelecki",
  "bieszczadzki, brzozowski, jarosławski, jasielski, krośnieński, leski, lubaczowski, przemyski, przeworski, sanocki, Krosno, Przemyśl",
  "dębicki, kolbuszowski, leżajski, łańcucki, mielecki, niżański, ropczycko-sędziszowski, rzeszowski, stalowowolski, strzyżowski, tarnobrzeski, Rzeszów, Tarnobrzeg",
  "Podlaskie, Białystok, Łomża, Suwałki, augustowski, białostocki, bielski, grajewski, hajnowski, kolneński, łomżyński, moniecki, sejneński, siemiatycki, sokólski, suwalski, wysokomazowiecki, zambrowski",
  "gdański, kwidzyński, malborski, nowodworski, starogardzki, sztumski, tczewski, Gdańsk, Sopot",
  "bytowski, chojnicki, człuchowski, kartuski, kościerski, lęborski, pucki, słupski, wejherowski, Gdynia, Słupsk",
  "bielski, cieszyński, pszczyński, żywiecki, Bielsko-Biała",
  "częstochowski, kłobucki, lubliniecki, myszkowski, Częstochowa",
  "gliwicki, tarnogórski, Bytom, Gliwice, Zabrze",
  "mikołowski, raciborski, rybnicki, wodzisławski, Jastrzębie-Zdrój, Rybnik, Żory",
  "bieruńsko-lędziński, Chorzów, Katowice, Mysłowice, Piekary Śląskie, Ruda Śląska, Siemianowice Śląskie, Świętochłowice, Tychy",
  "będziński, zawierciański, Dąbrowa Górnicza, Jaworzno, Sosnowiec",
  "Świętokrzyskie, Kielce, buski, jędrzejowski, kazimierski, kielecki, konecki, opatowski, ostrowiecki, pińczowski, sandomierski, skarżyski, starachowicki, staszowski, włoszczowski",
  "bartoszycki, braniewski, działdowski, elbląski, iławski, lidzbarski, nowomiejski, ostródzki, Elbląg",
  "ełcki, giżycki, gołdapski, kętrzyński, mrągowski, nidzicki, olecki, olsztyński, piski, szczycieński, węgorzewski, Olsztyn",
  "gostyński, jarociński, kaliski, kępiński, kościański, krotoszyński, leszczyński, ostrowski, ostrzeszowski, pleszewski, rawicki, Kalisz, Leszno",
  "gnieźnieński, kolski, koniński, słupecki, średzki, śremski, turecki, wrzesiński, Konin",
  "chodzieski, czarnkowsko-trzcianecki, grodziski, międzychodzki, nowotomyski, obornicki, pilski, szamotulski, wągrowiecki, wolsztyński, złotowski",
  "poznański, Poznań, Swarzędz, Luboń, Mosina, Kórnik, Dopiewo, Komorniki, Pobiedziska, Czerwonak, Puszczykowo, Rokietnica, Suchy Las, Tarnowo Podgórne, Kostrzyn, Buk, Kleszczewo, Murowana Goślina, Stęszew",
  "białogardzki, choszczeński, drawski, kołobrzeski, koszaliński, sławieński, szczecinecki, świdwiński, wałecki, Koszalin",
  "goleniowski, gryficki, gryfiński, kamieński, łobeski, myśliborski, policki, pyrzycki, stargardzki, Szczecin, Świnoujście"
];
const seats="Legnica|Wałbrzych|Wrocław|Bydgoszcz|Toruń|Lublin|Chełm|Zielona Góra|Łódź|Piotrków Trybunalski|Sieradz|Chrzanów|Kraków|Nowy Sącz|Tarnów|Płock|Radom|Siedlce|Warszawa|Warszawa II|Opole|Krosno|Rzeszów|Białystok|Gdańsk|Gdynia|Bielsko-Biała|Częstochowa|Gliwice|Rybnik|Katowice|Sosnowiec|Kielce|Elbląg|Olsztyn|Kalisz|Konin|Piła|Poznań|Koszalin|Szczecin".split("|");
export function findDistricts(query:string){
  const needle=normalize(query).replace(/^powiat /,"");
  return districts.flatMap((list,i)=>{
    const matches=[...new Set([seats[i],...list.split(", ")])].filter(s=>normalize(s).includes(needle));
    return matches.length || String(i+1)===needle ? [{id:i+1,name:seats[i],match:matches.find(s=>normalize(s)===needle)??matches[0]}]:[];
  });
}
