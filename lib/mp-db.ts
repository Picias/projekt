import { alignment, percent } from "@/lib/civic";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type { AttendanceComparison } from "@/lib/sejm-attendance";
import {
  createEmptyMpProfileStats,
  formatVoteLabel,
  type MpProfileStats,
  type MpVote,
} from "@/lib/mp-stats";
import type { InterpellationItem, VotingDeepDive } from "@/lib/sejm-voting";

const INTERPELLATIONS_LIMIT = 20;
const GLOSOWANIA_PAGE_SIZE = 1000;

type PoselFrekwencjaRow = {
  frekwencja_procent: number | null;
  total_glosowan: number;
  uczestniczyl_w: number;
};

type PoselGlosowanieRow = {
  sitting: number;
  numer_glosowania: number;
  data: string;
  tytul: string | null;
  temat: string | null;
  opis: string | null;
  glos: string;
  wynik: string | null;
  glosy_za: number | null;
  glosy_przeciw: number | null;
  glosy_wstrzymal: number | null;
  linia_klubu: string | null;
  zgodnosc_klubowa: boolean | null;
};

type InterpelacjaRow = {
  id: number;
  tytul: string;
  data: string | null;
  status: string | null;
  odbiorca: string | null;
};

export type MpProfileBundle = {
  club: ReturnType<typeof alignment>;
  refreshed: string | null;
  stats: MpProfileStats;
  comparison: AttendanceComparison;
  interpellations: InterpellationItem[];
  interpellationsTotal: number;
  voteDetails: Record<string, VotingDeepDive>;
};

function mapGlosowanieToVote(row: PoselGlosowanieRow): MpVote {
  return {
    date: row.data,
    sitting: row.sitting,
    title: row.tytul ?? undefined,
    topic: row.temat ?? undefined,
    description: row.opis ?? undefined,
    vote: row.glos,
    votingNumber: row.numer_glosowania,
  };
}

function outcomeLabelFromCode(code: string | null): string {
  switch (code) {
    case "passed":
      return "Przyjęta w głosowaniu";
    case "rejected":
      return "Odrzucona w głosowaniu";
    default:
      return "Wynik niejednoznaczny";
  }
}

function mapGlosowanieToDeepDive(row: PoselGlosowanieRow): VotingDeepDive {
  const outcome =
    row.wynik === "passed" || row.wynik === "rejected" || row.wynik === "inconclusive"
      ? row.wynik
      : "inconclusive";

  return {
    title: row.tytul ?? row.temat ?? "Głosowanie",
    description: row.opis ?? "",
    topic: row.temat ?? "",
    date: row.data,
    mpVote: row.glos,
    mpVoteLabel: formatVoteLabel(row.glos),
    clubLine: row.linia_klubu,
    clubLineLabel: row.linia_klubu ? formatVoteLabel(row.linia_klubu) : "Brak danych klubowych",
    clubAligned: row.zgodnosc_klubowa,
    outcome,
    outcomeLabel: outcomeLabelFromCode(row.wynik),
    yes: row.glosy_za ?? 0,
    no: row.glosy_przeciw ?? 0,
    abstain: row.glosy_wstrzymal ?? 0,
    partial: false,
    fallbackMessage: null,
  };
}

function voteKey(sitting: number, numer: number): string {
  return `${sitting}-${numer}`;
}

function mapInterpelacja(row: InterpelacjaRow): InterpellationItem {
  return {
    num: row.id,
    title: row.tytul,
    receiptDate: row.data ?? undefined,
    to: row.odbiorca ? row.odbiorca.split(", ") : undefined,
    status: row.status ?? undefined,
  };
}

export async function fetchAttendanceComparisonFromDb(
  mpId: number,
  clubName: string | null,
): Promise<AttendanceComparison> {
  const [{ data: mpRow }, { data: sejmRow }, clubResponse] = await Promise.all([
    supabaseAdmin
      .from("posel_frekwencja")
      .select("frekwencja_procent")
      .eq("posel_id", mpId)
      .maybeSingle(),
    supabaseAdmin
      .from("frekwencja_agregaty")
      .select("frekwencja_procent")
      .eq("klucz", "sejm")
      .maybeSingle(),
    clubName
      ? supabaseAdmin
          .from("frekwencja_agregaty")
          .select("frekwencja_procent")
          .eq("klucz", clubName)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const mpPercent = (mpRow as { frekwencja_procent: number | null } | null)?.frekwencja_procent ?? null;
  const sejmPercent =
    (sejmRow as { frekwencja_procent: number | null } | null)?.frekwencja_procent ?? null;
  const clubPercent =
    (clubResponse.data as { frekwencja_procent: number | null } | null)?.frekwencja_procent ??
    null;

  const hasAnyData = mpPercent !== null || clubPercent !== null || sejmPercent !== null;

  return {
    mp: mpPercent,
    club: clubPercent,
    clubName,
    sejm: sejmPercent,
    partial: mpPercent == null || sejmPercent == null || (Boolean(clubName) && clubPercent == null),
    fallbackMessage: hasAnyData
      ? null
      : "Brak danych porównawczych.",
  };
}

async function loadHistory(mpId:number) {
  async function part(from:number){
    const {data,error,count}=await supabaseAdmin.from("posel_glosowania")
      .select("sitting,numer_glosowania,data,tytul,temat,opis,glos,wynik,glosy_za,glosy_przeciw,glosy_wstrzymal,linia_klubu,zgodnosc_klubowa",from===0?{count:"exact"}:{})
      .eq("posel_id",mpId).order("sitting",{ascending:false}).order("numer_glosowania",{ascending:false})
      .range(from,from+GLOSOWANIA_PAGE_SIZE-1);
    if(error||!data)throw Error("Brak historii głosowań");
    return {rows:data as PoselGlosowanieRow[],count};
  }
  const {rows,count}=await part(0);
  if(count==null||rows.length===count)return rows;
  for(let offset=rows.length;offset<count;offset+=GLOSOWANIA_PAGE_SIZE*3){
    const pages=await Promise.all([0,1,2].map(n=>offset+n*GLOSOWANIA_PAGE_SIZE).filter(n=>n<count).map(part));
    for(const page of pages)rows.push(...page.rows);
  }
  if(rows.length!==count||new Set(rows.map(r=>r.sitting+"/"+r.numer_glosowania)).size!==count)throw Error("Niespójna historia");
  return rows;
}
// Public roll calls only. Coalesce parallel reads when visiting profiles from the comparison.
const histories=new Map<number,{expires:number;data:ReturnType<typeof loadHistory>}>();
function fetchPoselGlosowania(id:number) {
 const hit=histories.get(id);
 if(hit&&hit.expires>Date.now())return hit.data;
 if(histories.size>=8)histories.delete(histories.keys().next().value!);
 const data=loadHistory(id);
 histories.set(id,{data,expires:Date.now()+120000});
 data.catch(()=>{if(histories.get(id)?.data===data)histories.delete(id)});
 return data;
}

export async function fetchMpProfileBundleFromDb(
  mpId: number,
  clubName: string | null,
): Promise<MpProfileBundle> {
  const [
    frekwencjaResponse,
    glosowaniaResponse,
    interpelacjeResponse,
    interpelacjeCountResponse,
    comparison,
  ] = await Promise.all([
    supabaseAdmin.from("posel_frekwencja").select("*").eq("posel_id", mpId).maybeSingle(),
    fetchPoselGlosowania(mpId),
    supabaseAdmin
      .from("interpelacje")
      .select("*")
      .eq("posel_id", mpId)
      .order("data", { ascending: false })
      .limit(INTERPELLATIONS_LIMIT),
    supabaseAdmin
      .from("interpelacje")
      .select("id", { count: "exact", head: true })
      .eq("posel_id", mpId),
    fetchAttendanceComparisonFromDb(mpId, clubName),
  ]);

  const frekwencja = frekwencjaResponse.data as PoselFrekwencjaRow | null;
  const glosowania = glosowaniaResponse;
  const interpelacje = (interpelacjeResponse.data ?? []) as InterpelacjaRow[];
  const interpellationsTotal = interpelacjeCountResponse.count ?? interpelacje.length;
  const knownCount = interpelacjeCountResponse.count ?? (interpelacje.length || null);
  const attendance = frekwencja ? percent(frekwencja.uczestniczyl_w, frekwencja.total_glosowan) : null;

  const recentVotes = glosowania.map(mapGlosowanieToVote);
  const voteDetails: Record<string, VotingDeepDive> = {};

  for (const row of glosowania) {
    voteDetails[voteKey(row.sitting, row.numer_glosowania)] = mapGlosowanieToDeepDive(row);
  }

  const hasSyncedData =
    frekwencja !== null || glosowania.length > 0 || interpelacje.length > 0;

  const stats: MpProfileStats = frekwencja
    ? {
        attendancePercent: attendance,
        totalVotings: frekwencja.total_glosowan,
        participatedVotings: frekwencja.uczestniczyl_w,
        interpellationCount: knownCount,
        interpellationApproximate: knownCount !== null && interpelacjeCountResponse.count === null,
        recentVotes,
        partial: attendance === null || interpelacjeCountResponse.count === null,
        fallbackMessage: null,
      }
    : {
        ...createEmptyMpProfileStats(
          hasSyncedData
            ? null
            : "Statystyki są chwilowo niedostępne.",
        ),
        interpellationCount: knownCount,
        interpellationApproximate: knownCount !== null && interpelacjeCountResponse.count === null,
        recentVotes,
      };

  return {
    stats,
    club: alignment(glosowania),
    refreshed: frekwencjaResponse.data?.zaktualizowano_at ?? null,
    comparison,
    interpellations: interpelacje.map(mapInterpelacja),
    interpellationsTotal,
    voteDetails,
  };
}
