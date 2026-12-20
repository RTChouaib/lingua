import { requireUser, toResponse } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { polar } from "@/lib/polar";
import { env } from "@/lib/env";

export async function POST() {
  try {
    const user = await requireUser();
    await rateLimit(`portal:${user.id}`, 10, 3600);
    const session = await polar().customerSessions.create({
      externalCustomerId: user.id,
      returnUrl: `${env().APP_URL}/app/settings`,
    } as never);
    return Response.json({ url: (session as { customerPortalUrl: string }).customerPortalUrl });
  } catch (e) {
    return toResponse(e);
  }
}
