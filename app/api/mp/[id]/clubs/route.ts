import {membership} from "@/lib/groups";
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){
 const id=Number((await params).id);
 if(!Number.isSafeInteger(id)||id<1)return Response.json([],{status:400});
 return Response.json(await membership(id));
}