import { guardAi } from "@/lib/ai-access";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";

import { GenerateAiError, generateAiSummaryFromSejm } from "@/lib/generate-ai";
import { supabaseAdmin } from "@/lib/supabase-admin";


export const dynamic = "force-dynamic";
export const maxDuration = 120;

type GenerateAiBody = {
  numer_druku?: unknown;
};

export async function POST(request: Request) {
  let body: GenerateAiBody;

  try {
    body = (await request.json()) as GenerateAiBody;
  } catch {
    return NextResponse.json({ error: "Nieprawidłowe żądanie" }, { status: 400 });
  }

  const numerDruku =
    typeof body.numer_druku === "string" ? body.numer_druku.trim() : "";

  if (!/^\d{1,7}(?:-[A-Za-z0-9]+)?$/.test(numerDruku)) {
    return NextResponse.json(
      { error: "Wymagane pole: numer_druku" },
      { status: 400 },
    );
  }

  const denial=await guardAi();
  if(denial)return denial;
  const { data: ustawa, error: lookupError } = await supabaseAdmin
    .from("ustawy")
    .select("id, numer_druku")
    .eq("numer_druku", numerDruku)
    .maybeSingle();

  if (lookupError) {
    return NextResponse.json({ error: "Nie udało się odczytać druku." }, { status: 500 });
  }

  if (!ustawa) {
    return NextResponse.json(
      { error: "Nie znaleziono druku o podanym numerze." },
      { status: 404 },
    );
  }

  try {
    const { summary, tagi } = await generateAiSummaryFromSejm(numerDruku);

    const { error: updateError } = await supabaseAdmin
      .from("ustawy")
      .update({
        ...summary,
        zaktualizowano_at: new Date().toISOString(),
      })
      .eq("numer_druku", numerDruku);

    if (updateError) {
      return NextResponse.json({ error: "Nie udało się zapisać podsumowania." }, { status: 500 });
    }

    // Tagi obszarów to dodatek do wskaźnika wpływu — ich nieudany zapis nie
    // może unieważnić gotowego streszczenia, więc błąd pomijamy.
    if (tagi.length > 0) {
      await supabaseAdmin.from("ustawy").update({ tagi }).eq("numer_druku", numerDruku);
    }

    revalidatePath(`/ustawy/${ustawa.id}`);
    revalidatePath(`/ustawy/${encodeURIComponent(numerDruku)}`);

    return NextResponse.json({ status: "ok", ...summary });
  } catch (error) {
    if (error instanceof GenerateAiError && [404,422].includes(error.status)) {
      return NextResponse.json({error:error.message},{status:error.status});
    }
    return NextResponse.json({error:"Chwilowo nie można przygotować skrótu. Skorzystaj z dokumentu poniżej."},{status:503});
  }
}
