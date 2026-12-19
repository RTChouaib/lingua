"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function SignOut() {
  const router = useRouter();
  return (
    <button className="py-1 text-ink-2 hover:text-forest" onClick={async () => { await authClient.signOut(); router.push("/"); router.refresh(); }}>
      Sign out
    </button>
  );
}
