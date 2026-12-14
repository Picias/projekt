import Groups from "@/components/groups";
export default async function Page({searchParams}:{searchParams:Promise<{id?:string}>}){return <Groups type="clubs" code={(await searchParams).id}/>}