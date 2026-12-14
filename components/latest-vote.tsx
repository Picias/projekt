import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { positions } from "@/lib/seats";
import { validTally, voteKind } from "@/lib/civic";
import { formatDataGlosowania, type Glosowanie } from "@/lib/glosowania";
import { shortenTitle } from "@/lib/ustawa";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function LatestVote(){
  const {data} = await supabaseAdmin.from("glosowania").select("*")
    .order("data_glosowania",{ascending:false,nullsFirst:false})
    .order("numer_glosowania",{ascending:false}).limit(1);
  const v: Glosowanie | undefined = data?.[0];
  if (!v || !validTally({yes:v.za,no:v.przeciw,abstain:v.wstrzymalo_sie,notParticipating:v.nieobecni})) return null;
  const total=v.za+v.przeciw+v.wstrzymalo_sie;
  const fills = ["#30c68b","#f27487","#eebc50","#8494af"];
  return <Link className="panel stack snapshot" href={"/glosowania/"+v.sitting+"/"+v.numer_glosowania}>
    <span className="section-title">Z sali sejmowej <ArrowUpRight size={17}/></span>
    <p className="muted">{formatDataGlosowania(v.data_glosowania)} · nr {v.sitting}/{v.numer_glosowania}</p>
    <svg viewBox="0 0 544 284" aria-hidden="true">
      {positions.map(([x,y],i) => <circle key={i} cx={x} cy={y} r={5.5}
        fill={i<v.za?fills[0]:i<v.za+v.przeciw?fills[1]:i<total?fills[2]:i<total+v.nieobecni?fills[3]:"var(--line)"}/>)}
      <text x="272" y="227" fontSize="54" textAnchor="middle" fill="currentColor" fontWeight="bold">{total}</text>
      <text x="272" y="263" fontSize="24" textAnchor="middle" fill="var(--muted)">głosujących</text>
    </svg>
    <div className="vote-key">{[v.za,v.przeciw,v.wstrzymalo_sie,v.nieobecni].map((n,i)=>
      <span key={i}><i style={{background:fills[i]}}/>{["Za","Przeciw","Wstrz.","Bez głosu"][i]} <b>{n??"—"}</b></span>)}</div>
    <strong>{shortenTitle(v.tytul,115)}</strong>
    <span className="muted">{voteKind(v)} · Ostatnie w bazie powiązane z drukiem</span>
    <span className="link">Sprawdź głosy posłów →</span><small className="muted">Na karcie znajdziesz też symulator większości.</small>
  </Link>
}
