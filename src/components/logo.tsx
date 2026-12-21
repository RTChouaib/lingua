import Image from "next/image";
import Link from "next/link";

export function Logo({ href = "/", size = 28, className = "font-serif text-xl" }: { href?: string; size?: number; className?: string }) {
  return (
    <Link href={href} className={`inline-flex items-center gap-2 ${className}`}>
      <Image src="/logo-mark.png" alt="" width={size} height={size} className="rounded-md" priority />
      <span>Lingua</span>
    </Link>
  );
}
