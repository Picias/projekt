import { getSessionUserId } from "./supabase-server";

const attempts = new Map<string, number[]>();
export async function guardAi() {
  const id = await getSessionUserId();
  if (!id) return Response.json({error:"Zaloguj się, aby użyć analizy AI."},{status:401});
  if (!process.env.OPENAI_API_KEY) return Response.json({error:"Analiza AI jest chwilowo niedostępna. Możesz nadal czytać dokumenty źródłowe."},{status:503});
  const now=Date.now();
  for(const [key, times] of attempts) if(times.at(-1)! < now-60000) attempts.delete(key);
  const recent=(attempts.get(id)??[]).filter(t=>t>now-60000);
  if(recent.length>=4)return Response.json({error:"Zbyt wiele zapytań. Spróbuj za minutę."},{status:429});
  attempts.set(id,[...recent,now]);
  return null;
}
