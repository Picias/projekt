import {Retry} from "@/components/actions";
import Link from "next/link";
import { Suspense } from "react";
import { ScrollText, SearchX, ShieldAlert, Snowflake } from "lucide-react";

import BackButton from "@/components/back-button";
import EmptyState from "@/components/EmptyState";
import UstawaCard from "@/components/ustawa-card";
import UstawyFilters, { UstawyFiltersFallback } from "@/components/ustawy-filters";
import WatchedUstawySection from "@/components/watched-ustawy-section";
import {catalog} from "@/lib/catalog";
import {isBill} from "@/lib/documents";
import {ReadingSwitch} from "@/components/reading";
import {
 buildUstawyQuery, collectUstawyFilterOptions, countActiveUstawyFilters, fitsFilters, getUstawyEmptyCopy, parseUstawyFilters,
  USTAWY_PAGE_SIZE, type UstawyFilters as Filters,
} from "@/lib/ustawa-filters";

export const dynamic = "force-dynamic";
type UstawyPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function emptyStatePresentation(filters: Filters) {
  const copy = getUstawyEmptyCopy(filters);

  if (copy.tone === "zamrazarka") {
    return { ...copy, icon: Snowflake, iconClassName: "text-cyan-400/30" };
  }

  if (copy.tone === "zawetowane") {
    return { ...copy, icon: ShieldAlert, iconClassName: "text-red-400/30" };
  }

  return { ...copy, icon: SearchX, iconClassName: "text-emerald-400/25" };
}

function UstawyEmptyResults({ filters }: { filters: Filters }) {
  const { title, description, icon, iconClassName } = emptyStatePresentation(filters);

  return (
    <div className="rounded-2xl border border-dashed border-white/20 bg-white/5">
      <EmptyState
        icon={icon}
        iconClassName={iconClassName}
        title={title}
        description={description}
      />
      <div className="flex justify-center pb-6">
        <Link
          href="/ustawy"
          className="flex min-h-11 items-center rounded-xl bg-green-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-green-800"
        >
          Wyczyść wszystko
        </Link>
      </div>
    </div>
  );
}

export default async function UstawyPage({ searchParams }: UstawyPageProps) {
  const filters = parseUstawyFilters(await searchParams);

  const catalogRows=await catalog().catch(()=>null);
  const documents=filters.specjalne==="zawetowane";
  const facetRows=(catalogRows??[]).filter(r=>documents||isBill(r.tytul_oficjalny));
  const results=facetRows.filter(r=>fitsFilters(r,filters));
  const total=results.length;
  const ustawy=(filters.sort==="asc"?results.reverse():results).slice(0,filters.limit);
  const filterOptions = collectUstawyFilterOptions(facetRows, filters);

  const isBrowsing =
    Boolean(filters.q) || Boolean(filters.obszar) || countActiveUstawyFilters(filters) > 0;
  const hasMore = ustawy.length < total;

  return (
    <div className="flex w-full max-w-full flex-col gap-6 overflow-x-hidden px-5 py-5">
      <div className="section-title"><BackButton/><Link href="/terminy">Wkrótce w życie →</Link></div>

      <header>
        <h1 className="text-3xl font-bold leading-tight">Ustawy</h1>
        <p className="mt-2 text-base leading-relaxed text-white/80">
          Projekty ustaw X kadencji. Przeglądaj według tematu, autora i etapu prac.
        </p>
      </header>

      <ReadingSwitch/>
      <p className="muted">Etapy według zapisanej kopii. Nowsze informacje znajdziesz na karcie projektu. <Link className="link" href="/szukaj">Szukaj we wszystkich drukach →</Link></p>
      <Suspense fallback={<UstawyFiltersFallback />}>
        <UstawyFilters options={filterOptions} />
      </Suspense>

      {/* Skrót do własnej listy przeszkadzałby w przeglądaniu wyników, więc
          pokazujemy go tylko przy pustym wyszukiwaniu. */}
      {isBrowsing ? null : <WatchedUstawySection />}

      <section>
        <div className="mb-3 flex items-center gap-2">
          <ScrollText size={16} className="text-emerald-300" aria-hidden />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-white/70">
            {isBrowsing
              ? "Wyniki"
              : filters.sort === "asc"
                ? "Najstarsze projekty"
                : "Najnowsze projekty"}
          </h2>
          <span className="ml-auto text-sm text-white/75" aria-live="polite">
            {documents?"Druki · ":"Projekty · "}{total}
          </span>
        </div>

        {!catalogRows ? <Retry/> : total === 0 ? (
          isBrowsing ? (
            <UstawyEmptyResults filters={filters} />
          ) : (
            <Retry>Lista ustaw jest chwilowo niedostępna.</Retry>
          )
        ) : (
          <div className="flex flex-col gap-3">
            {ustawy.map((ustawa) => (
              <UstawaCard key={ustawa.id} ustawa={ustawa} />
            ))}

            {hasMore ? (
              <Link
                href={`/ustawy${buildUstawyQuery({
                  ...filters,
                  limit: filters.limit + USTAWY_PAGE_SIZE,
                })}`}
                scroll={false}
                className="flex min-h-12 items-center justify-center rounded-2xl border border-white/20 bg-white/5 py-3 text-center text-base font-semibold text-white transition-colors hover:border-white/35 hover:bg-white/10"
              >
                Pokaż więcej ({total - ustawy.length})
              </Link>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
