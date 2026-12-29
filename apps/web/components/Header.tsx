"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShoppingBag, User } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useAuth } from "@/lib/auth";

export default function Header() {
  const { count, setOpen } = useCart();
  const { user, loading } = useAuth(), dark = usePathname() === "/";
  return (
    <header className={`sticky top-0 z-30 border-b border-sand bg-paper/85 text-ink backdrop-blur ${dark ? "theme-dark" : ""}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/" className="font-serif text-2xl tracking-tight text-forest">RICOZ</Link>
        <nav className="hidden gap-8 text-sm md:flex">
          <Link href="/shop">Shop</Link><Link href="/#how">How it works</Link><Link href="/quality">Quality lab reports</Link>
        </nav>
        <div className="flex items-center gap-1">
          {!loading && (user
            ? <Link href="/account" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm hover:bg-cream"><User size={18} /><span className="hidden sm:inline">{user.fullName.split(" ")[0]}</span></Link>
            : <Link href="/login" className="rounded-full px-3 py-2 text-sm hover:bg-cream">Log in</Link>)}
          <button onClick={() => setOpen(true)} aria-label={`Open cart, ${count} items`} className="relative rounded-full p-2 hover:bg-cream">
            <ShoppingBag size={22} />
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-forest text-[11px] text-paper">{count}</span>}
          </button>
        </div>
      </div>
    </header>
  );
}
