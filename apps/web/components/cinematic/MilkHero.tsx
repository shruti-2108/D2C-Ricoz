"use client";
// Scene 1+2: scroll-driven milk pour. GSAP ScrollTrigger scrubs one progress value (0..1); everything below is a pure function of it.
import { useEffect, useRef } from "react";
import Link from "next/link";

const E = (t: number) => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
const C = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
const NS = "http://www.w3.org/2000/svg";
const GLASS = "M112 130 L288 130 L272 520 Q270 542 248 542 L152 542 Q130 542 128 520 Z";

export default function MilkHero() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current!; let cleanup = () => {};
    const q = <T extends Element>(s: string) => el.querySelector(s) as unknown as T;
    const milk = q("#milk"), surf = q("#surf"), stream = q("#stream"), glass = q("#glass"), cam = q("#cam"), swirl = q("#swirl"), drops = q("#drops"), powder = q("#powder");
    const brand = q<HTMLElement>("#brand"), hint = q<HTMLElement>("#hint"), bar = q<HTMLElement>("#bar");
    const D: SVGCircleElement[] = [], PW: { el: SVGCircleElement; x: number; d: number; r: number }[] = [];
    for (let i = 0; i < 8; i++) { const c = document.createElementNS(NS, "circle"); c.setAttribute("fill", "#FFFDF7"); c.setAttribute("stroke", "#cfc8b3"); c.setAttribute("stroke-width", ".6"); drops.appendChild(c); D.push(c); }
    for (let j = 0; j < 44; j++) { const c = document.createElementNS(NS, "circle"); c.setAttribute("fill", j % 3 ? "#F3E9C6" : "#E8D89C"); powder.appendChild(c); PW.push({ el: c, x: 150 + ((j * 53) % 100), d: (j % 11) / 11 * 0.45, r: 1.2 + (j % 4) * 0.5 }); }
    const wide = () => innerWidth > 820;
    function render(p: number) {
      const a = E(p / 0.1); glass.setAttribute("opacity", String(a)); glass.setAttribute("transform", `translate(0 ${(1 - a) * 40})`);
      const sy = 520 - E((p - 0.1) / 0.45) * 300; milk.setAttribute("y", String(sy)); surf.setAttribute("cy", String(sy)); surf.setAttribute("rx", String(86 + Math.sin(p * 90) * 1.5));
      const top = E((p - 0.52) / 0.08) * sy, h = p <= 0.1 ? 0 : Math.max(0, sy - top);
      stream.setAttribute("y", String(top)); stream.setAttribute("height", String(h)); stream.setAttribute("x", String(196 + Math.sin(p * 70) * 1.2));
      const pouring = p > 0.1 && p < 0.6;
      D.forEach((d, i) => { const ph = (p * 16 + i * 0.31) % 1; d.setAttribute("cx", String(200 + (i - 3.5) * 11 * ph)); d.setAttribute("cy", String(sy - Math.sin(ph * Math.PI) * (30 + i * 2))); d.setAttribute("r", String(2.4 * (1 - ph * 0.5))); d.setAttribute("opacity", String(pouring ? (1 - ph) * 0.9 : 0)); });
      const qq = (p - 0.56) / 0.26;
      PW.forEach((o, i) => { const s = C(qq * 1.45 - o.d), y = -20 + (sy + 6) * s * s; o.el.setAttribute("cx", String(o.x + Math.sin(s * 7 + i) * 9)); o.el.setAttribute("cy", String(y)); o.el.setAttribute("r", String(o.r)); o.el.setAttribute("opacity", String(s > 0 && s < 1 ? 0.9 * (1 - E((s - 0.85) / 0.15)) : 0)); });
      const sw = E((p - 0.74) / 0.12) * (1 - E((p - 0.9) / 0.1) * 0.55); swirl.setAttribute("opacity", String(sw)); swirl.setAttribute("transform", `translate(0 ${sy + 30}) rotate(${p * 420} 200 0)`);
      const cm = E((p - 0.86) / 0.14), w = wide(), s2 = 1 + cm * (w ? 0.16 : 0.05);
      cam.setAttribute("transform", `translate(${-cm * (w ? 95 : 0) + 200 * (1 - s2)} ${300 * (1 - s2) - (w ? 0 : cm * 30)}) scale(${s2})`);
      const b = E((p - 0.88) / 0.12); brand.style.opacity = String(b); brand.style.transform = (w ? "translateY(-50%) " : "") + `translateY(${(1 - b) * 18}px)`; brand.style.pointerEvents = b > 0.5 ? "auto" : "none";
      hint.style.opacity = String(1 - E(p / 0.05)); bar.style.transform = `scaleX(${p})`;
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { el.style.height = "100svh"; render(1); return; }
    render(0);
    (async () => {
      const gsap = (await import("gsap")).default, { ScrollTrigger } = await import("gsap/ScrollTrigger");
      gsap.registerPlugin(ScrollTrigger);
      const px = { p: 0 };
      const tw = gsap.to(px, { p: 1, ease: "none", onUpdate: () => render(px.p), scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.8 } });
      const onResize = () => ScrollTrigger.refresh(); addEventListener("resize", onResize);
      cleanup = () => { removeEventListener("resize", onResize); tw.scrollTrigger?.kill(); tw.kill(); };
    })();
    return () => cleanup();
  }, []);

  return (
    <div ref={root} style={{ height: "420vh", position: "relative" }}>
      <div style={{ position: "sticky", top: 0, height: "100svh", overflow: "hidden", display: "grid", placeItems: "center", background: "radial-gradient(ellipse 55% 50% at 50% 42%, #24382e 0%, #101a15 55%, #080d0a 100%)" }}>
        <svg viewBox="0 0 400 600" role="img" aria-label="Milk pouring into a glass, then powder dissolving into it" style={{ height: "min(78vh, 660px)", width: "auto", overflow: "visible" }}>
          <defs>
            <clipPath id="gc"><path d={GLASS} /></clipPath>
            <linearGradient id="mg" x1="0" x2="1"><stop offset="0" stopColor="#E9E3D2" /><stop offset=".45" stopColor="#FFFDF7" /><stop offset="1" stopColor="#E2DCC9" /></linearGradient>
            <radialGradient id="sw"><stop offset="0" stopColor="#E8D89C" stopOpacity=".75" /><stop offset="1" stopColor="#E8D89C" stopOpacity="0" /></radialGradient>
          </defs>
          <g id="cam"><g id="glass" opacity="0">
            <ellipse cx="200" cy="552" rx="110" ry="11" fill="#000" opacity=".55" /><ellipse cx="200" cy="545" rx="90" ry="6" fill="#A7B99A" opacity=".12" />
            <path d={GLASS} fill="#fff" opacity=".07" />
            <g clipPath="url(#gc)"><rect id="milk" x="100" y="520" width="200" height="440" fill="url(#mg)" /><ellipse id="surf" cx="200" cy="520" rx="86" ry="7" fill="#FFFDF7" />
              <g id="swirl" opacity="0"><ellipse cx="200" cy="0" rx="70" ry="26" fill="url(#sw)" /><ellipse cx="170" cy="30" rx="40" ry="14" fill="url(#sw)" /><ellipse cx="235" cy="48" rx="36" ry="12" fill="url(#sw)" /></g></g>
            <path d={GLASS} fill="none" stroke="#ffffff" strokeOpacity=".5" strokeWidth="2" />
            <path d="M124 150 L137 515" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".7" /><path d="M270 160 L260 400" stroke="#fff" strokeWidth="2" opacity=".5" />
          </g>
          <rect id="stream" x="196" y="-10" width="8" height="0" rx="4" fill="#FFFDF7" /><g id="drops" /><g id="powder" /></g>
        </svg>
        <div id="brand" className="theme-dark absolute bottom-6 left-0 right-0 px-6 pt-10 text-center text-ink opacity-0 md:bottom-auto md:left-[54%] md:right-auto md:top-1/2 md:max-w-[420px] md:px-0 md:pt-0 md:text-left" style={{ background: "linear-gradient(transparent, rgb(var(--c-paper)) 35%)" }}>
          <p className="text-[11px] font-semibold uppercase tracking-[.18em] opacity-60">Family nutrition</p>
          <h1 className="text-5xl text-forest md:text-8xl">RICOZ</h1>
          <h2 className="mt-3 text-xl md:text-3xl">Little moments. Better everyday nourishment.</h2>
          <p className="mb-6 mt-3 hidden text-ink/70 md:block">Thoughtfully imagined nutrition for growing families.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3 md:mt-0 md:justify-start"><a href="#collection" className="btn btn-primary">Explore the Collection</a><a href="#brand-reveal" className="btn btn-ghost">Discover RICOZ</a></div>
        </div>
        <div id="hint" className="theme-dark text-ink absolute bottom-6 left-1/2 -translate-x-1/2 text-center"><span className="text-[11px] font-semibold uppercase tracking-[.18em] opacity-60">Scroll to pour</span><i className="mx-auto mt-2 block h-9 w-px bg-white/50" /></div>
        <div id="bar" className="absolute bottom-0 left-0 h-[3px] w-full origin-left scale-x-0 bg-[#A7B99A]" />
      </div>
    </div>
  );
}
