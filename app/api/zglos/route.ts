import {getSessionUserId} from "@/lib/supabase-server";
import {supabaseAdmin} from "@/lib/supabase-admin";
export async function POST(req:Request){
  const body=await req.json().catch(()=>null);
  const opis=typeof body?.opis==="string"?body.opis.trim():"";
  const sciezka=typeof body?.path==="string"?body.path:"";
  if(opis.length<8||opis.length>1800||!/^\/(?!\/)[a-zA-Z0-9/_-]{0,349}$/.test(sciezka))
    return Response.json({error:"Sprawdź opis i adres strony."},{status:400});
  const user_id=await getSessionUserId();
  if(!user_id)return Response.json({error:"Aby wysłać zgłoszenie, zaloguj się."},{status:401});
  const {error}=await supabaseAdmin.from("zgloszenia").insert({user_id,sciezka,opis});
  if(error)return Response.json({error:error.code==="PGRST205"?"Formularz oczekuje na uruchomienie w bazie. Pobierz kopię zgłoszenia.":"Nie udało się zapisać zgłoszenia."},{status:503});
  return Response.json({ok:true});
}
