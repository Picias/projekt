import type { VotingDetails } from "@/lib/sejm-voting";
import type { Glosowanie } from "@/lib/glosowania";

export function validTally(d: VotingDetails) {
  const values = [d.yes, d.no, d.abstain];
  if (d.kind === "ON_LIST" || d.votingOptions?.length ||
      !values.every(n => n != null && Number.isInteger(n) && n >= 0)) return false;
  const total = d.yes! + d.no! + d.abstain!;
  const missing = d.notParticipating ?? 0;
  return total > 0 && Number.isInteger(missing) && missing >= 0 && total + missing <= 460 &&
    (d.totalVoted == null || d.totalVoted === total);
}

export function votingThreshold(d: VotingDetails) {
  if (!validTally(d)) return null;
  const { majorityVotes, majorityType } = d;
  const decisive = d.yes! + d.no!;
  const total = decisive + d.abstain!;
  if (total < 230) return null;
  if (majorityVotes != null) {
    return Number.isInteger(majorityVotes) && majorityVotes > 0 && majorityVotes <= 460 ? majorityVotes : null;
  }
  if (majorityType === "SIMPLE_MAJORITY") return Math.floor(decisive / 2) + 1;
  switch (majorityType) {
    case "ABSOLUTE_MAJORITY": return Math.floor(total/2) + 1;
    case "MAJORITY_TWO_THIRDS": return Math.ceil(total*2/3);
    case "MAJORITY_THREE_FIFTHS": return Math.ceil(total*3/5);
    case "ABSOLUTE_STATUTORY_MAJORITY": return 231;
    case "STATUTORY_MAJORITY_TWO_THIRDS": return 307;
    case "STATUTORY_MAJORITY_THREE_FIFTHS": return 276;
    default: return null;
  }
}

export function voteKind(v: Pick<Glosowanie, "temat"|"tytul">) {
  const title = normalize(v.tytul || "");
  const s = (v.temat?.trim() || v.tytul || "").toLowerCase().replace(/\s+/g," ");
  if (/odrzuceni\S* (?:\w+ )?poprawk/.test(s)) return "Poprawka lub wniosek";
  if (/odrzuceni\S* (?:w całości )?(?:projekt|ustaw)|wniosek o odrzucenie/.test(s)) return "Wniosek o odrzucenie";
  if (/poprawk|wniosk(?:iem|u|i) mniejszości|wniose[kc] mniejszości/.test(s) && !/z (?:przyjętymi )?poprawkami/.test(s)) return "Poprawka lub wniosek";
  if (/projekty ustaw|projektów ustaw|weto|ponown\S* uchwaleni|senat|odrzuc|uchwał|przerw|odesłani|skierowani|wniosek|wnioskiem/.test(s)) return "Inne głosowanie";
  // A short topic needs the bill identity from the agenda. A report may cover multiple bills.
  if (/projekt(?:ow|y|ami|ach) ustaw|projekt(?:u|em|cie)? uchwal|ponowne uchwalenie/.test(title) ||
      (title.match(/\bprojek(?:t(?:u|em)?|cie) ustawy\b/g)?.length??0)>1) return "Inne głosowanie";
  if (/^(?:głosowanie nad )?całością projektu(?: z (?:przyjętymi )?poprawkami)?[. ]*$/.test(s) &&
      /\bprojek(?:t(?:u|em)?|cie) ustawy\b/.test(title)) return "Całość ustawy";
  if (/całoś(?:cią|ci) (?:projektu )?ustawy|przyjęci(?:em|e) (?:w całości )?projektu ustawy|uchwaleni(?:em|e) ustawy/.test(s)) return "Całość ustawy";
  return "Inne głosowanie";
}

export function principalVote(votes: Glosowanie[]) {
  return votes.find(v => voteKind(v) === "Całość ustawy") ?? votes[0] ?? null;
}

export function percent(n: number, total: number) {
  return Number.isFinite(n) && Number.isFinite(total) && total > 0 && n >= 0 && n <= total
    ? Math.round(n * 1000 / total) / 10 : null;
}

export function alignment(rows: { zgodnosc_klubowa: boolean | null; glos: string }[]) {
  const comparable = rows.filter(row => typeof row.zgodnosc_klubowa === "boolean" && ["YES","NO","ABSTAIN"].includes(row.glos));
  return { rate: percent(comparable.filter(r => r.zgodnosc_klubowa).length, comparable.length), total: comparable.length };
}

export function normalize(value: string) {
  return value.toLowerCase().replaceAll("ł","l").normalize("NFD").replace(/\p{M}/gu,"").trim();
}

export function dayInWarsaw(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone:"Europe/Warsaw" }).format(date);
}

export function daysAgo(n: number, date = dayInWarsaw()) {
  const d = new Date(date+"T12:00:00Z");
  d.setUTCDate(d.getUTCDate()-n);
  return d.toISOString().slice(0,10);
}

export function isBroadcast(video: {startDateTime?: string; endDateTime?: string; videoLink?: string; playerLinkIFrame?: string} | null, now=new Date()) {
  if (!video?.startDateTime || !(video.videoLink || video.playerLinkIFrame)) return false;
  const local=(d:Date)=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw",dateStyle:"short",timeStyle:"medium"}).format(d).replace(" ","T");
  const stamp=(s:string)=> /(?:Z|[+-]\d\d:?\d\d)$/.test(s) ? local(new Date(s)) : s.replace(" ","T").slice(0,19);
  const current=local(now);
  if (![video.startDateTime,video.endDateTime].every(s => !s || Number.isFinite(Date.parse(s)))) return false;
  const start=stamp(video.startDateTime);
  return start.slice(0,10)===current.slice(0,10) && start<=current && (!video.endDateTime || current<stamp(video.endDateTime));
}


export function voteMeaning(kind: ReturnType<typeof voteKind>, passed:boolean|null) {
  if (kind==="Wniosek o odrzucenie") return "Głos za oznaczał poparcie odrzucenia projektu." +
    (passed===null?"":passed?" Wniosek przyjęto.":" Wniosek nie uzyskał wymaganej większości.");
  if (kind==="Całość ustawy") return passed===null?"Głos za oznaczał poparcie projektu w wersji poddanej pod głosowanie.":
    passed?"Sejm przyjął projekt w tym głosowaniu. Termin obowiązywania przepisów sprawdź w ogłoszonym akcie.":"Projekt nie uzyskał wymaganej większości w tym głosowaniu.";
  return kind==="Poprawka lub wniosek"?"Rozstrzygnięcie dotyczy tej poprawki lub wniosku. Wynik głosowania nad całym projektem może być inny.":"Głos za oznaczał poparcie rozpatrywanej propozycji. Sprawdź treść w protokole.";
}
