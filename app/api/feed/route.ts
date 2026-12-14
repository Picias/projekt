import {alertFeed} from "@/lib/feed";
export const dynamic="force-dynamic";
export async function GET(){
  try{return Response.json(await alertFeed(),{headers:{"Cache-Control":"private, no-store"}})}
  catch{return Response.json({error:"Nie można pobrać powiadomień."},{status:503})}
}
