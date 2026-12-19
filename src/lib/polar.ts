import { Polar } from "@polar-sh/sdk";
import { env } from "./env";

let client: Polar | undefined;
/** Server-only. The access token never leaves the server. */
export const polar = () =>
  (client ??= new Polar({ accessToken: env().POLAR_ACCESS_TOKEN, server: env().POLAR_ENV }));

export const PRODUCTS = () => ({
  monthly: env().POLAR_PRODUCT_MONTHLY_ID,
  yearly: env().POLAR_PRODUCT_YEARLY_ID,
});

export function productFor(interval: "monthly" | "yearly"): string {
  return PRODUCTS()[interval];
}
