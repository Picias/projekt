import {fetchPrintPdfUrl} from "@/lib/generate-ai";
export async function GET(_:Request,{params}:{params:Promise<{num:string}>}){
  const {num}=await params;
  if(!/^\d{1,7}(?:-[a-zA-Z0-9]+)?$/.test(num))return new Response("Nieprawidłowy druk.",{status:400});
  return Response.redirect(await fetchPrintPdfUrl(num).catch(()=>"https://www.sejm.gov.pl/Sejm10.nsf/druk.xsp?nr="+encodeURIComponent(num)));
}
