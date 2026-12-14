import MojKanal from "@/components/moj-kanal";
import MojOkreg from "@/components/moj-okreg";
import {Setup} from "@/components/personal";
import {Rows} from "@/components/actions";
import { createServerSupabase } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/admin";
import WiecejView from "@/components/wiecej-view";

export default async function WiecejPage() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <><WiecejView isAdmin={isAdminEmail(user?.email)} /><div className="page">
    <Rows items={[{href:"/kompas",title:"Mój kompas i historia głosów"},{href:"/porownaj",title:"Porównaj posłów"},{href:"/powiadomienia",title:"Powiadomienia"},{href:"/obietnice",title:"Obietnice i monitor tematów"},{href:"/senat",title:"Senat i dalsze etapy"},{href:"/zapisane",title:"Na później"},{href:"/przewodnik",title:"Słownik i metodologia"},{href:"#ustawienia",title:"Ustawienia"}]}/>
    <MojKanal/><MojOkreg/>
    <h2 id="ustawienia" className="section-title scroll-mt-24">Ustawienia</h2><Setup/>
    </div></>;
}
