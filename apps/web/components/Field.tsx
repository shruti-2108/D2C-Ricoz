import { InputHTMLAttributes } from "react";
import { Check } from "lucide-react";
import ProductArt from "./ProductArt";

export default function Field({ label, error, ...p }: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (<label className="block text-sm"><span className="mb-1.5 block font-medium text-ink/75">{label}</span><input {...p} className="input" aria-invalid={!!error} />{error && <span className="err block" role="alert">{error}</span>}</label>);
}
/** Two-panel auth layout: brand panel + form. */
export const Shell = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <div className="mx-auto grid max-w-5xl overflow-hidden px-5 py-10 md:min-h-[76vh] md:grid-cols-[1fr_1.1fr] md:py-14">
    <aside className="relative hidden flex-col justify-between overflow-hidden rounded-l-[28px] bg-forest p-10 text-paper md:flex">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-paper/10 blur-2xl" />
      <div><span className="font-serif text-3xl">RICOZ</span><p className="mt-10 font-serif text-4xl leading-[1.1]">Nutrition that disappears into dinner.</p></div>
      <div className="relative my-8 flex items-end justify-center gap-3">
        <div className="w-24 rotate-[-6deg] rounded-2xl bg-paper/10 p-2"><ProductArt art={{ type: "pouch", color: "#73513D" }} name="Cocoa Blend" /></div>
        <div className="w-28 rounded-2xl bg-paper/15 p-2"><ProductArt art={{ type: "sachets", color: "#A7B99A" }} name="Daily Sachet" /></div>
        <div className="w-24 rotate-[6deg] rounded-2xl bg-paper/10 p-2"><ProductArt art={{ type: "box", color: "#E8D89C" }} name="Discovery Box" /></div></div>
      <ul className="space-y-2.5 text-sm text-paper/85">{["Track every order in one place", "Save addresses for faster checkout", "Reorder your favourites in a tap"].map((t) => <li key={t} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-paper/20"><Check size={12} /></span>{t}</li>)}</ul>
    </aside>
    <div className="rounded-[28px] border border-sand bg-milk p-7 shadow-sm md:rounded-l-none md:rounded-r-[28px] md:border-l-0 md:p-12">
      <p className="eyebrow">Your RICOZ account</p><h1 className="mt-2 text-4xl md:text-5xl">{title}</h1>{sub && <p className="mt-2 text-ink/65">{sub}</p>}<div className="mt-8">{children}</div></div>
  </div>);
