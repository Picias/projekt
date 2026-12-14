import {SejmTabs} from "@/components/bottom-nav";
import {Retry} from "@/components/actions";
import Link from "next/link";
import SpeechDirectory from "@/components/speech-directory";
import {supabaseAdmin} from "@/lib/supabase-admin";
import type { Metadata } from "next";
import BackButton from "@/components/back-button";
import SpeechViewer from "@/components/speech-viewer";
import { trustedStreamUrl } from "@/lib/sejm-speech-types";

type WystapieniePageProps = {
  searchParams: Promise<{ id?:string; path?: string; video?: string; stream?: string }>;
};

export const metadata: Metadata = {
  title: "Wystąpienie — SEJM ON",
  description: "Retransmisja i stenogram wystąpienia poselskiego z Sejmu RP.",
};

export default async function WystapieniePage({ searchParams }: WystapieniePageProps) {
  const {id, path: rawPath, video: rawVideo, stream: rawStream } = await searchParams;
  const path = rawPath?.trim() ?? "";
  const videoPath = rawVideo?.trim() ?? "";
  const streamUrl = trustedStreamUrl(rawStream);

  if (!path) {
    const {data,error}=await supabaseAdmin.from("poslowie").select("id,imie_nazwisko").order("imie_nazwisko").limit(900);
    const mp=data?.some(p=>p.id===Number(id))?Number(id):0;
    return <div className="page"><SejmTabs/><h1>Wystąpienia</h1>
      {!!mp&&<Link className="link" href="/wystapienia">← Zmień mówcę</Link>}
      {error?<Retry/>:<SpeechDirectory key={mp} id={mp} people={data??[]}/>}</div>
  }

  return (
    <div className="flex flex-col gap-6 px-5 py-5">
      <BackButton />
      <SpeechViewer path={path} videoPath={videoPath || null} streamUrl={streamUrl} />
    </div>
  );
}
