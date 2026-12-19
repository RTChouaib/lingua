import { z } from "zod";
import { requireUser, toResponse, HttpError } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";
import { polar, productFor } from "@/lib/polar";
import { env } from "@/lib/env";
import { getPlan } from "@/lib/entitlements";

const Body = z.object({ interval: z.enum(["monthly", "yearly"]) });

export async function POST(req: Request) {
  try {
    const user = await requireUser();
    await rateLimit(`checkout:${user.id}`, 10, 3600);
    const { interval } = Body.parse(await req.json());
    if ((await getPlan(user.id)) === "pro") throw new HttpError(409, "You already have an active Pro subscription.");

    const checkout = await polar().checkouts.create({
      products: [productFor(interval)],
      externalCustomerId: user.id,          // links the Polar customer to our user id
      customerEmail: user.email,
      successUrl: `${env().APP_URL}/settings?checkout=success`, // informational only; access comes from the webhook
      returnUrl: `${env().APP_URL}/pricing`,
    });
    return Response.json({ url: checkout.url });
  } catch (e) {
    if (e instanceof z.ZodError) return Response.json({ error: "Invalid request." }, { status: 400 });
    return toResponse(e);
  }
}
