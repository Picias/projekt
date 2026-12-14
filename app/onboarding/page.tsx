import {Setup} from "@/components/personal";
import {safeNextPath} from "@/lib/profile";
export default async function Page({searchParams}:{searchParams:Promise<{next?:string}>}){
  return <div className="page"><h1>Twój SejmON</h1><Setup wizard nextPath={safeNextPath((await searchParams).next)}/></div>
}