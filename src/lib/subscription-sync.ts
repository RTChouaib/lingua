import { sql } from "drizzle-orm";
import { db } from "@/db";
import { polarWebhookEvent, subscription } from "@/db/schema";

/** Minimal shape of the Polar subscription payload fields we rely on. */
export interface PolarSubscriptionData {
  id: string;
  status: string;
  customerId: string;
  productId: string;
  currentPeriodEnd?: Date | string | null;
  cancelAtPeriodEnd?: boolean;
  modifiedAt?: Date | string | null;
  createdAt: Date | string;
  customer?: { externalId?: string | null } | null;
}

const toDate = (v: Date | string | null | undefined) => (v ? new Date(v) : null);

/**
 * Apply one verified webhook event exactly once.
 * - Event id insert + state change share a transaction: a crash leaves neither, so Polar's retry reprocesses.
 * - A duplicate event id conflicts and is skipped.
 * - Out-of-order delivery is handled by only overwriting rows whose provider_modified_at is older.
 * Returns "duplicate" | "applied" | "ignored".
 */
export async function applySubscriptionEvent(
  eventId: string, eventType: string, data: PolarSubscriptionData,
): Promise<"duplicate" | "applied" | "ignored"> {
  return db.transaction(async (tx) => {
    const inserted = await tx.insert(polarWebhookEvent)
      .values({ eventId, eventType }).onConflictDoNothing().returning({ id: polarWebhookEvent.eventId });
    if (inserted.length === 0) return "duplicate";

    const userId = data.customer?.externalId;
    if (!userId) return "ignored"; // not created through our checkout; nothing to attach it to

    const modified = toDate(data.modifiedAt) ?? toDate(data.createdAt) ?? new Date();
    await tx.insert(subscription).values({
      userId,
      polarCustomerId: data.customerId,
      polarSubscriptionId: data.id,
      productId: data.productId,
      status: data.status,
      currentPeriodEnd: toDate(data.currentPeriodEnd),
      cancelAtPeriodEnd: data.cancelAtPeriodEnd ?? false,
      providerModifiedAt: modified,
    }).onConflictDoUpdate({
      target: subscription.polarSubscriptionId,
      set: {
        status: sql`excluded.status`,
        productId: sql`excluded.product_id`,
        currentPeriodEnd: sql`excluded.current_period_end`,
        cancelAtPeriodEnd: sql`excluded.cancel_at_period_end`,
        providerModifiedAt: sql`excluded.provider_modified_at`,
        updatedAt: sql`now()`,
      },
      setWhere: sql`${subscription.providerModifiedAt} <= excluded.provider_modified_at`,
    });
    return "applied";
  });
}

/**
 * Pull the user's subscriptions straight from Polar (authenticated server-to-server call) and apply them.
 * Used after checkout so access doesn't depend on webhook timing. The URL parameter grants nothing;
 * only what Polar's API returns for this user's externalCustomerId counts.
 */
export async function syncSubscriptionFromPolar(userId: string): Promise<void> {
  try {
    const { polar } = await import("./polar");
    const pages = await polar().subscriptions.list({ externalCustomerId: userId, limit: 10 } as never);
    for await (const page of pages as unknown as AsyncIterable<{ result: { items: PolarSubscriptionData[] } }>) {
      for (const sub of page.result.items) {
        const stamp = new Date(sub.modifiedAt ?? sub.createdAt).getTime();
        await applySubscriptionEvent(`sync:${sub.id}:${stamp}`, "sync", {
          ...sub, customer: { externalId: sub.customer?.externalId ?? userId },
        });
      }
    }
  } catch (e) {
    console.error("polar_sync_failed", e instanceof Error ? e.message.slice(0, 300) : "unknown");
  }
}
