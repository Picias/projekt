import {checkedSummary} from "./briefs";
import { supabaseAdmin } from "@/lib/supabase-admin";
import type { Ustawa } from "@/lib/ustawa";

/**
 * Adres druku przyjmuje zarówno klucz z bazy, jak i numer druku sejmowego
 * (np. /ustawy/1234 i /ustawy/PL-1234), więc kolumnę do filtrowania wybieramy
 * po tym, czy segment ścieżki jest liczbą.
 */
export async function fetchUstawaByParam(idOrNumer: string): Promise<Ustawa | null> {
  const numericId = Number(idOrNumer);
  const column = Number.isInteger(numericId) && idOrNumer.trim() !== "" ? "id" : "numer_druku";
  const value = column === "id" ? numericId : decodeURIComponent(idOrNumer);

  const { data,error } = await supabaseAdmin
    .from("ustawy")
    .select("*")
    .eq(column, value)
    .maybeSingle();

  if(error) throw Error("Nie można pobrać druku.");
  return data ? checkedSummary(data as Ustawa) : null;
}
