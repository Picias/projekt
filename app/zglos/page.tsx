import Report from "@/components/report";
export default async function ReportPage({searchParams}:{searchParams:Promise<{path?:string}>}){
 const {path}=await searchParams;
 return <div className="page"><h1>Zgłoś błąd</h1><p className="muted">Opisz problem i jeśli możesz, dodaj źródło. Pomiń dane osobowe. Do zgłoszenia dołączymy identyfikator konta.</p><Report path={typeof path==="string"&&/^\/(?!\/)[a-zA-Z0-9/_-]{0,349}$/.test(path)?path:"/"}/></div>
}
