export default function Loading(){
 return <div className="page" role="status" aria-busy="true">
   <p className="overline">Wczytuję dane…</p>
   <div className="h-28 panel motion-safe:animate-pulse"/><div className="h-60 panel motion-safe:animate-pulse"/>
 </div>
}
