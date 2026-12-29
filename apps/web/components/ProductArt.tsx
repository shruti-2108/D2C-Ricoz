// Conceptual packaging art (not final packaging). Product names are HTML-escaped before entering the SVG.
import type { Art } from "@/lib/catalog";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const short = (n: string) => n.replace("RICOZ ", "").replace(" — Unflavoured", "").toUpperCase().slice(0, 22);
function label(x: number, y: number, name: string) {
  return `<rect x="${x}" y="${y}" width="96" height="86" rx="4" fill="#FFFDF7"/><text x="${x + 48}" y="${y + 30}" text-anchor="middle" font-family="DM Serif Display,Georgia,serif" font-size="19" fill="#234C3A">RICOZ</text>` +
    `<text x="${x + 48}" y="${y + 52}" text-anchor="middle" font-family="Manrope,sans-serif" font-size="8.5" font-weight="600" fill="#252A25">${esc(short(name))}</text>` +
    `<text x="${x + 48}" y="${y + 74}" text-anchor="middle" font-family="Manrope,sans-serif" font-size="6.5" fill="#252A25" opacity=".6">CONCEPT ART</text>`;
}
export function artSvg(art: Art | undefined, name: string) {
  const c = art?.color ?? "#234C3A", t = art?.type ?? "pouch", sh = '<ellipse cx="100" cy="282" rx="62" ry="7" fill="#252A25" opacity=".16"/>';
  let b: string;
  if (t === "box") b = sh + `<path d="M30 60 H150 V268 H30 Z" fill="${c}"/><path d="M150 60 L176 74 V252 L150 268 Z" fill="#000" opacity=".22"/><path d="M30 60 L56 46 H176 L150 60 Z" fill="#fff" opacity=".22"/>` + label(42, 112, name);
  else if (t === "bag") b = sh + `<path d="M34 70 H166 L174 100 V250 Q174 270 156 270 H44 Q26 270 26 250 V100 Z" fill="${c}"/><rect x="30" y="62" width="140" height="14" rx="2" fill="#000" opacity=".14"/>` + label(52, 124, name);
  else if (t === "sachets") b = sh + [[40, 150, -8], [70, 126, 2], [100, 150, 10]].map(([x, y, r]) => `<g transform="rotate(${r} ${x + 30} 200)"><rect x="${x}" y="${y - 30}" width="62" height="190" rx="3" fill="${c}"/><rect x="${x + 8}" y="${y + 22}" width="46" height="60" fill="#FFFDF7"/><text x="${x + 31}" y="${y + 46}" text-anchor="middle" font-family="DM Serif Display,Georgia,serif" font-size="11" fill="#234C3A">RICOZ</text><text x="${x + 31}" y="${y + 66}" text-anchor="middle" font-family="Manrope,sans-serif" font-size="5.5" fill="#252A25" opacity=".6">CONCEPT</text></g>`).join("");
  else b = sh + `<path d="M38 40 H162 L170 62 V262 Q170 274 158 274 H42 Q30 274 30 262 V62 Z" fill="${c}"/><rect x="34" y="34" width="132" height="14" rx="2" fill="#000" opacity=".12"/>` + label(52, 112, name) + '<path d="M40 60 V260" stroke="#fff" stroke-opacity=".2" stroke-width="6"/>';
  return `<svg viewBox="0 0 200 300" role="img" aria-label="Concept packaging art for ${esc(name)}">${b}</svg>`;
}
export default function ProductArt({ art, name, className }: { art?: Art; name: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: artSvg(art, name) }} />;
}
