import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { vocabularyItem } from "@/db/schema";
import { requireUser, toResponse } from "@/lib/session";
import { ownedVocab, vocabDto } from "@/lib/dal";

const Patch = z.object({ notes: z.string().max(1000).optional(), mastered: z.boolean().optional() }).strict();
type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await ownedVocab(user.id, id);
    const patch = Patch.parse(await req.json());
    const [row] = await db.update(vocabularyItem).set(patch)
      .where(and(eq(vocabularyItem.id, id), eq(vocabularyItem.userId, user.id))).returning();
    return Response.json({ item: vocabDto(row!) });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Invalid update." }, { status: 400 });
    return toResponse(e);
  }
}

export async function DELETE(_req: Request, { params }: Ctx) {
  try {
    const user = await requireUser();
    const { id } = await params;
    await ownedVocab(user.id, id);
    await db.delete(vocabularyItem).where(and(eq(vocabularyItem.id, id), eq(vocabularyItem.userId, user.id)));
    return new Response(null, { status: 204 });
  } catch (e) {
    return toResponse(e);
  }
}
