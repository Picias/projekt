import {principalVote} from "./civic";
import { isGlosPosla, type Glosowanie, type GlosPosla } from "@/lib/glosowania";
import { supabaseAdmin } from "@/lib/supabase-admin";

const GLOSOWANIE_COLUMNS =
  "id, ustawa_id, sitting, numer_glosowania, tytul, temat, data_glosowania, za, przeciw, wstrzymalo_sie, nieobecni";

export type GlosPoslaZProfilem = {
  posel_id: number;
  imie_nazwisko: string;
  nazwisko: string | null;
  // Nazwę klubu potwierdzamy na dzień głosowania.
  klub: string | null;
  zdjecie_url: string | null;
  glos: GlosPosla;
};

type PoselJoin = {
  id: number;
  imie_nazwisko: string;
  nazwisko: string | null;
  partia: string | null;
  zdjecie_url: string | null;
};

function readPoselJoin(value: unknown): PoselJoin | null {
  if (Array.isArray(value)) {
    return (value[0] as PoselJoin | undefined) ?? null;
  }

  return (value as PoselJoin | null) ?? null;
}

export async function billVotes(id:number) {
  const {data}=await supabaseAdmin.from("glosowania").select(GLOSOWANIE_COLUMNS).eq("ustawa_id",id).order("data_glosowania",{ascending:false,nullsFirst:false}).order("numer_glosowania",{ascending:false});
  return (data??[]) as Glosowanie[];
}
export async function fetchMainVote(id:number) {
  return principalVote(await billVotes(id));
}

export async function countGlosowaniaUstawy(ustawaId: number): Promise<number> {
  const { count } = await supabaseAdmin
    .from("glosowania")
    .select("id", { count: "exact", head: true })
    .eq("ustawa_id", ustawaId);

  return count ?? 0;
}

export async function fetchGlosyZProfilami(
  glosowanieId: number,
): Promise<GlosPoslaZProfilem[]> {
  const { data } = await supabaseAdmin
    .from("glosy_poslow")
    .select("posel_id, klub, glos, poslowie(id, imie_nazwisko, nazwisko, partia, zdjecie_url)")
    .eq("glosowanie_id", glosowanieId)
    .range(0, 999);

  const glosy: GlosPoslaZProfilem[] = [];

  for (const row of data ?? []) {
    const posel = readPoselJoin((row as { poslowie: unknown }).poslowie);
    const glos = (row as { glos: string }).glos;

    if (!posel || !isGlosPosla(glos)) {
      continue;
    }

    glosy.push({
      posel_id: Number((row as { posel_id: number }).posel_id),
      imie_nazwisko: posel.imie_nazwisko,
      nazwisko: posel.nazwisko,
      klub: (row as { klub: string | null }).klub ?? null,
      zdjecie_url: posel.zdjecie_url,
      glos,
    });
  }

  return glosy;
}

/**
 * Głosy posłów obserwowanych przez użytkownika — zwracane jako mapa
 * posel_id → głos, żeby sekcja na stronie ustawy mogła je dopiąć do listy
 * obserwowanych bez drugiego zapytania o profile.
 */
export async function fetchGlosyObserwowanych(
  glosowanieId: number,
  poselIds: number[],
): Promise<Record<number, GlosPosla>> {
  if (poselIds.length === 0) {
    return {};
  }

  const { data } = await supabaseAdmin
    .from("glosy_poslow")
    .select("posel_id, glos")
    .eq("glosowanie_id", glosowanieId)
    .in("posel_id", poselIds);

  const mapa: Record<number, GlosPosla> = {};

  for (const row of data ?? []) {
    const glos = (row as { glos: string }).glos;

    if (isGlosPosla(glos)) {
      mapa[Number((row as { posel_id: number }).posel_id)] = glos;
    }
  }

  return mapa;
}

export async function fetchSittingNumbers(): Promise<number[]> {
  const { data, error } = await supabaseAdmin
    .from("glosowania")
    .select("sitting")
    .order("sitting", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const fromVotings = [
    ...new Set((data ?? []).map((row) => Number((row as { sitting: number }).sitting))),
  ].filter((sitting) => sitting > 0);

  if (fromVotings.length > 0) {
    return fromVotings;
  }

  const { data: posiedzenia } = await supabaseAdmin
    .from("posiedzenia")
    .select("numer")
    .order("numer", { ascending: false });

  return [
    ...new Set((posiedzenia ?? []).map((row) => Number((row as { numer: number }).numer))),
  ].filter((sitting) => sitting > 0);
}
