"use client";
import {useState} from "react";
import Link from "next/link";
export default function Report({path}:{path:string}){
 const [opis,change]=useState("");
 const [busy,wait]=useState(false);
 const [error,warn]=useState("");
 const [done,finish]=useState(false);
 async function send(e:React.FormEvent){
   e.preventDefault();
   wait(true);warn("");
   try{
     const r=await fetch("/api/zglos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({path,opis})});
     if(r.ok)finish(true);else warn((await r.json()).error);
   }catch{warn("Nie udało się wysłać zgłoszenia.")}
   finally{wait(false)}
 }
 return done?<p role="status">Dziękujemy. Zgłoszenie zostało zapisane.</p>:<form className="panel stack" onSubmit={send}>
    <p>Strona {path}</p><textarea required minLength={8} maxLength={1800} rows={6} value={opis} onChange={e=>change(e.target.value)} aria-label="Opis błędu" className="field" placeholder="Co wymaga poprawy?"/>
    <button disabled={busy} className="action primary">{busy?"Wysyłanie…":"Wyślij zgłoszenie"}</button>
    {error&&<><p role="alert">{error}</p><div className="hrow">{error.includes("zaloguj")&&<Link className="link" href="/login">Logowanie</Link>}<a className="action" download="sejmon-zgloszenie.txt" href={"data:text/plain;charset=utf-8,"+encodeURIComponent(path+"\n"+opis)}>Pobierz kopię</a></div></>}
 </form>
}
