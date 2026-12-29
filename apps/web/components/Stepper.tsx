import { Check } from "lucide-react";
const STEPS = ["Cart", "Details & payment", "Pay", "Done"];
export default function Stepper({ current }: { current: number }) {
  return (<ol className="flex items-center gap-2 text-xs font-semibold" aria-label="Checkout progress">{STEPS.map((s, i) => (
    <li key={s} className="flex items-center gap-2"><span className={`grid h-6 w-6 place-items-center rounded-full text-[11px] ${i < current ? "bg-forest text-paper" : i === current ? "border-2 border-forest text-forest" : "border border-sand text-ink/40"}`}>{i < current ? <Check size={12} /> : i + 1}</span>
      <span className={`hidden sm:inline ${i === current ? "text-ink" : "text-ink/45"}`}>{s}</span>{i < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-sand sm:w-10" />}</li>))}</ol>);
}
