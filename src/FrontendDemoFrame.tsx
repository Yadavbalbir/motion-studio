import { useMemo, type ReactNode } from "react";
import { clamp, out } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { Puppet, type PoseName } from "./motion/Puppet";
import { feKeyTimes } from "./frontendModel";
import mouthData from "./data/frontend-skills-mouth.json";
import { Big, Kicker, Marker, NEON, Pill, Pop, Stamp, Tile, backOut, fade } from "./AvatarDemoFrame";
import "./emailNotes.css";
import "./avatarDemo.css";
import "./skillsDemo.css";
import "./frontendSites.css";

// Frontend Skills Short (slug frontend-skills): the locked avatar at the bottom, websites on top. Every website is a real
// 1280x800 page layout (HTML in a foreignObject, styles in frontendSites.css) scaled into a browser window, so the "AI slop"
// pages look like real, polished sites and the skill-made "tapri" page can build itself element by element.
const INK = "#111", SOFT = "#77797e", RED = "#e5322d", GREEN = "#2a9d4b", ORANGE = "#d97757";
const HALDI = "#f5b700", KINK = "#1c1b4d", MASALA = "#a8321e";

const ease = (u: number) => u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
/** Room around HTML blocks so their CSS shadows are not cut off at the foreignObject edge (matches .fe .fo padding). */
const PAD = 160;
const typed = (s: string, u: number) => s.slice(0, Math.round(s.length * clamp(u)));

// ---------- HTML-in-SVG frames ----------
/** A browser window (title bar + scaled 1280px site) centred at (cx, cy), drawn at width w with vh px of page visible. */
function Browser({ cx, cy, w, vh, url, rot = 0, s = 1, o = 1, children }: { cx: number; cy: number; w: number; vh: number; url: string; rot?: number; s?: number; o?: number; children: ReactNode }) {
  const h = vh + 44;
  if (o <= 0) return null;
  return <g opacity={o} transform={`translate(${cx} ${cy}) rotate(${rot}) scale(${s}) translate(${-w / 2} ${-h / 2})`}>
    <foreignObject x={-PAD} y={-PAD} width={w + PAD * 2} height={h + PAD * 2}>
      <div className="fo"><div className="win" style={{ width: w }}>
        <div className="bar"><i /><i /><i /><b>{url}</b></div>
        <div className="view" style={{ height: vh }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1280, height: 800, transform: `scale(${w / 1280})`, transformOrigin: "0 0" }}>{children}</div>
        </div>
      </div></div>
    </foreignObject>
  </g>;
}
function Phone({ x, y, k, o = 1, dx = 0, children }: { x: number; y: number; k: number; o?: number; dx?: number; children: ReactNode }) {
  if (o <= 0) return null;
  return <g opacity={o} transform={`translate(${dx} 0)`}>
    <foreignObject x={x - PAD} y={y - PAD} width={390 * k + 28 + PAD * 2} height={844 * k + 28 + PAD * 2}>
      <div className="fo"><div className="phone"><div className="screen" style={{ width: 390 * k, height: 844 * k }}>
        <div className="island" style={{ transform: `scale(${k / .8})` }} />
        <div style={{ position: "absolute", left: 0, top: 0, width: 390, height: 844, transform: `scale(${k})`, transformOrigin: "0 0" }}>{children}</div>
      </div></div></div>
    </foreignObject>
  </g>;
}
/** Any HTML block at (x, y), drawn at its natural size (w x h) and scaled by s. */
function Html({ x, y, w, h, s = 1, o = 1, children }: { x: number; y: number; w: number; h: number; s?: number; o?: number; children: ReactNode }) {
  if (o <= 0) return null;
  return <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}>
    <foreignObject x={-PAD} y={-PAD} width={w + PAD * 2} height={h + PAD * 2}><div className="fo">{children}</div></foreignObject>
  </g>;
}

// ---------- art ----------
function GlassArt({ fill = 1, steam = 1, t = 0 }: { fill?: number; steam?: number; t?: number }) {
  const top = 462 - (462 - 196) * out(fill), wob = Math.sin(t * 3) * 4;
  return <svg viewBox="0 -40 300 520" width="100%" height="100%">
    <defs>
      <linearGradient id="fe-tea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d08f45" /><stop offset="1" stopColor="#6e3512" /></linearGradient>
      <linearGradient id="fe-tea2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".18" stopColor="#fff" stopOpacity=".35" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".85" stopColor="#000" stopOpacity=".12" /></linearGradient>
      <clipPath id="fe-cup"><path d="M40 150 L260 150 L232 452 Q230 462 220 462 L80 462 Q70 462 68 452 Z" /></clipPath>
    </defs>
    <ellipse cx="150" cy="470" rx="120" ry="14" fill={KINK} opacity=".25" />
    <g fill="none" stroke="#fff6e0" strokeWidth="10" strokeLinecap="round" strokeDasharray="220" strokeDashoffset={220 * (1 - steam)} transform={`translate(${wob} 0)`}>
      <path d="M115 132 C 92 104, 136 86, 112 56 S 122 8, 104 -18" opacity=".9" />
      <path d="M155 128 C 134 96, 176 78, 152 44 S 164 -4, 148 -32" opacity=".75" />
      <path d="M195 134 C 176 108, 214 92, 192 64 S 200 22, 186 2" opacity=".6" />
    </g>
    <g clipPath="url(#fe-cup)">
      <rect x="0" y="150" width="300" height="320" fill="#fff8de" opacity=".62" />
      <rect x="0" y={top} width="300" height={470 - top} fill="url(#fe-tea)" />
      {fill > .05 && <rect x="0" y={top - 6} width="300" height="16" fill="#ecc489" />}
      <g stroke="#fff" strokeOpacity=".22" strokeWidth="7">
        {[[62, 86], [92, 108], [122, 131], [150, 150], [178, 169], [208, 192], [238, 214]].map(([a, b]) => <line key={a} x1={a} y1="150" x2={b} y2="462" />)}
      </g>
      <rect x="0" y="150" width="300" height="320" fill="url(#fe-tea2)" />
    </g>
    <path d="M40 150 L260 150 L232 452 Q230 462 220 462 L80 462 Q70 462 68 452 Z" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="4" />
    <ellipse cx="150" cy="150" rx="110" ry="9" fill="none" stroke="#fff" strokeWidth="4" opacity=".85" />
  </svg>;
}
const StampArt = () => <svg viewBox="0 0 200 200" width="100%" height="100%">
  <defs><path id="fe-ring" d="M100 100 m-74 0 a74 74 0 1 1 148 0 a74 74 0 1 1 -148 0" /></defs>
  <circle cx="100" cy="100" r="98" fill={KINK} />
  <circle cx="100" cy="100" r="54" fill="none" stroke={HALDI} strokeWidth="2" strokeDasharray="3 6" />
  <text fontFamily="Avenir Next Condensed" fontWeight="700" fontSize="21" fill={HALDI} letterSpacing="2"><textPath href="#fe-ring">adrak ✦ elaichi ✦ masala ✦ cutting ✦ since 6 am ✦</textPath></text>
  <text x="100" y="118" textAnchor="middle" fontFamily="ITF Devanagari" fontWeight="700" fontSize="52" fill="#fff6e0">चाय</text>
</svg>;
const StonesArt = ({ t = 0 }: { t?: number }) => <svg viewBox="0 0 460 470" width="100%" height="100%">
  <defs>
    <radialGradient id="fe-st1" cx=".4" cy=".3" r=".8"><stop offset="0" stopColor="#f6e7e4" /><stop offset="1" stopColor="#b9a2a0" /></radialGradient>
    <radialGradient id="fe-st2" cx=".4" cy=".3" r=".8"><stop offset="0" stopColor="#f1dcd9" /><stop offset="1" stopColor="#a88f8d" /></radialGradient>
    <radialGradient id="fe-st3" cx=".4" cy=".3" r=".8"><stop offset="0" stopColor="#e9eee9" /><stop offset="1" stopColor="#93a598" /></radialGradient>
  </defs>
  <g fill="none" stroke="#d4af37" strokeWidth="2" opacity=".55">
    {[0, 1, 2].map((i) => { const u = ((t * .4 + i / 3) % 1); return <ellipse key={i} cx="230" cy="430" rx={60 + 170 * u} ry={8 + 24 * u} opacity={1 - u} />; })}
  </g>
  <ellipse cx="230" cy="420" rx="150" ry="22" fill="#2d3436" opacity=".12" />
  <ellipse cx="230" cy="378" rx="150" ry="52" fill="url(#fe-st2)" />
  <ellipse cx="226" cy="300" rx="118" ry="44" fill="url(#fe-st3)" />
  <ellipse cx="234" cy="234" rx="88" ry="36" fill="url(#fe-st1)" />
  <ellipse cx="230" cy="180" rx="58" ry="26" fill="url(#fe-st2)" />
  <g transform={`rotate(${Math.sin(t * 1.5) * 3} 300 160)`}>
    <path d="M300 160 C 360 60, 440 70, 450 20 C 400 30, 330 40, 300 160 Z" fill="#a8d5ba" />
    <path d="M300 160 C 350 90, 400 60, 450 20" fill="none" stroke="#7fb393" strokeWidth="3" />
  </g>
</svg>;

// ---------- the websites ----------
const Nexora = () => <div className="site s-nexora"><div className="grid" /><div className="glow" />
  <nav><div className="logo"><i />Nexora</div><span>Features</span><span>Pricing</span><span>Customers</span><span>Blog</span><span className="cta">Sign up</span></nav>
  <div className="hero"><span className="pill">✨ Introducing Nexora 2.0 →</span>
    <h1>Supercharge your workflow with <span>AI</span></h1>
    <p>The all-in-one platform that helps modern teams move faster, collaborate better and ship with confidence.</p>
    <div className="btns"><span>Get started free →</span><span>Watch demo ▶</span></div></div>
  <div className="cards">{([["⚡", "Lightning fast", "Built for speed at every step of your workflow."], ["🔒", "Secure by default", "Enterprise-grade security, out of the box."], ["🚀", "Scale effortlessly", "Grow from one user to thousands with ease."]] as const).map(([i, b, s]) =>
    <div className="card" key={b}><i>{i}</i><b>{b}</b><small>{s}</small></div>)}</div>
</div>;
const Hearth = ({ pulse = 0 }: { pulse?: number }) => <div className="site s-hearth">
  <nav><div className="logo">Hearth &amp; Co.</div><span>Collections</span><span>Journal</span><span>About</span><span className="cta">Visit the studio →</span></nav>
  <div className="hero"><div className="eyebrow">OUR PHILOSOPHY</div>
    <h1>Thoughtfully crafted for <em>modern</em> living</h1>
    <p>Timeless pieces designed with intention, made by hand for the spaces you love.</p>
    <div><span className="btn">Discover more →</span><span className="meta">Design · Craft · Purpose</span></div></div>
  <div className="art"><div className="sun" /><div className="hill" /><div className="hill2" /></div>
  <div className="cards">{[["01", "Sustainably sourced", "Materials chosen with care."], ["02", "Made by hand", "Crafted by skilled artisans."], ["03", "Built to last", "Pieces for generations."]].map(([u, b, s]) =>
    <div className="card" key={u} style={{ transform: `translateY(${-pulse * 14}px)`, boxShadow: pulse > 0 ? `0 6px 24px rgba(0,0,0,.1), 0 0 0 ${4 * pulse}px ${RED}` : undefined }}><u>{u}</u><b>{b}</b><small>{s}</small></div>)}</div>
</div>;
const Volt = () => <div className="site s-volt">
  <nav><div className="logo">volt<i>.</i></div><span>/PRODUCT</span><span>/DOCS</span><span>/PRICING</span><span className="cta">Get access →</span></nav>
  <div className="label">// 01 — PLATFORM</div>
  <h1>Build faster.<br />Ship smarter<i>.</i></h1>
  <p>The developer platform for teams who refuse to slow down. Deploy, scale and monitor in one place.</p>
  <div className="btn">Start building →</div>
  <div className="bento">
    <div className="b"><small>UPTIME</small><big>99.9<i>%</i></big></div>
    <div className="b"><small>DEPLOYS / DAY</small><big>12<i>k</i></big></div>
    <div className="b wide"><small>// LATENCY</small><div className="bars">{[40, 62, 48, 80, 55, 96, 70, 58, 84, 66].map((h, i) => <span key={i} className={i === 5 ? "hi" : ""} style={{ height: `${h}%` }} />)}</div></div>
  </div>
</div>;
const Chai0 = () => <div className="site s-chai0">
  <nav><div className="logo">☕ ChaiCafe</div><span>Menu</span><span>About</span><span>Contact</span><span className="cta">Order Now</span></nav>
  <div className="hero"><span className="pill">✨ Freshly brewed every day</span>
    <h1>Experience the Perfect Cup of Chai</h1>
    <p>Discover handcrafted chai made with premium ingredients, served with love in a cozy atmosphere.</p>
    <span className="btn">Order Now →</span></div>
  <div className="cards">{[["☕", "Premium Quality", "Only the finest tea leaves."], ["🍪", "Fresh Snacks", "Baked fresh every morning."], ["🚚", "Fast Delivery", "Hot chai at your doorstep."]].map(([i, b, s]) =>
    <div className="card" key={b}><i>{i}</i><b>{b}</b><small>{s}</small></div>)}</div>
</div>;
const TICKER = "Cutting ₹20 ✦ Adrak ₹25 ✦ Elaichi ₹25 ✦ Bun maska ₹30 ✦ Poha ₹40 ✦ Vada pav ₹25 ✦ ";
/** The skill-made chai page. b = build progress 0..1 (each element arrives on its own beat), t = clock for idle motion. */
function Tapri({ b = 1, t = 0, t0 = 0 }: { b?: number; t?: number; t0?: number }) {
  const g = (a: number, z: number) => clamp((b - a) / (z - a));
  const chai = g(.08, .3), stamp = g(.3, .5), h1 = g(.35, .62), price = g(.55, .75), btn = g(.65, .8), tick = g(.7, .9), glass = g(.18, .34);
  return <div className="site s-tapri">
    <div className="truck" style={{ transform: `scaleX(${out(g(0, .15))})`, transformOrigin: "0 0" }} />
    <div className="sun" style={{ opacity: chai, transform: `scale(${.6 + .4 * out(chai)})` }} />
    <nav style={{ opacity: g(.04, .18) }}><div className="logo">tapri</div><span>Menu</span><span>Find us</span><span>Open 6 am – midnight</span><span className="cta">Order on WhatsApp</span></nav>
    <div className="chai" style={{ opacity: clamp(chai * 3), transform: `translateY(${(1 - backOut(chai)) * 140}px) scale(${.75 + .25 * backOut(chai)})`, transformOrigin: "30% 80%" }}>चाय</div>
    <div className="glass" style={{ opacity: clamp(glass * 3), transform: `translateY(${(1 - out(glass)) * 260}px)` }}><GlassArt fill={g(.26, .6)} steam={g(.45, .8)} t={t} /></div>
    <div className="stamp" style={{ opacity: clamp(stamp * 3), transform: `rotate(${(1 - out(stamp)) * -220 + t * 22}deg) scale(${backOut(stamp)})` }}><StampArt /></div>
    <div className="copy">
      <h1><span style={{ display: "inline-block", clipPath: `inset(-30% ${(1 - clamp(h1 * 2)) * 100}% -30% 0)` }}>Kadak,</span><br />
        <span style={{ display: "inline-block", clipPath: `inset(-30% ${(1 - clamp(h1 * 2 - 1)) * 100}% -30% 0)` }}>every time.</span></h1>
      <p style={{ opacity: g(.5, .65) }}>Adrak, elaichi or plain cutting. Boiled twice in a dented kettle, poured in a glass you can hold.</p>
      <div className="price" style={{ opacity: clamp(price * 4) }}><b>₹{Math.round(20 * out(price))}</b><span>one cutting</span></div>
      <span className="btn" style={{ display: "inline-block", transform: `scale(${backOut(btn)})`, opacity: clamp(btn * 3) }}>Get a cutting</span>
    </div>
    <div className="ticker" style={{ transform: `translateY(${(1 - out(tick)) * 80}px)` }}>
      <div style={{ transform: `translateX(${-Math.max(0, t - t0) * 70}px)`, display: "flex", gap: 34 }}>{(TICKER + TICKER + TICKER).split("✦").map((s, i) =>
        <span key={i} style={{ display: "flex", gap: 34 }}>{s.trim()}<em>✦</em></span>)}</div>
    </div>
  </div>;
}
const TapriM = ({ t = 0 }: { t?: number }) => <div className="site-m s-tapri-m"><div className="truck" /><div className="sun" />
  <div className="logo">tapri</div><div className="menu" />
  <div className="chai">चाय</div><div className="glass"><GlassArt t={t} /></div>
  <h1>Kadak,<br />every time.</h1>
  <p>Adrak, elaichi or plain cutting. Boiled twice, poured in a glass you can hold.</p>
  <div className="price">₹20<span>one cutting</span></div>
  <div className="btn">Get a cutting</div>
</div>;
const Spa = ({ t = 0 }: { t?: number }) => <div className="site s-spa">
  <div className="blob1" style={{ transform: `rotate(${Math.sin(t * .8) * 4}deg)` }} /><div className="blob2" style={{ transform: `translateY(${Math.sin(t * 1.1) * 10}px)` }} />
  <nav><div className="logo">Serenity</div><span>Rituals</span><span>Space</span><span>Gift cards</span><span className="cta">Book a ritual</span></nav>
  <h1>Slow down.<br /><i>Breathe in.</i></h1>
  <p>Ninety quiet minutes of warm stones, soft light and nowhere else to be.</p>
  <div className="btns"><span>Book a ritual</span><span>See the rituals</span></div>
  <div className="stones"><StonesArt t={t} /></div>
  <div className="reviews"><div className="rv"><b>★★★★★</b>“I forgot my phone existed for two hours.”</div><div className="rv sage"><b>★★★★★</b>“The calmest room in the city.”</div></div>
</div>;

// ---------- cards ----------
const FIRST = [["#f4f1ea", "Cream", "#F4F1EA"], ["#d97757", "Terracotta", "#D97757"], ["#2b2a27", "Charcoal", "#2B2A27"], ["#e8dcc8", "Sand", "#E8DCC8"], ["#8a9a7b", "Sage", "#8A9A7B"]];
const FINAL = [["#f5b700", "Haldi", "#F5B700"], ["#1c1b4d", "Kettle ink", "#1C1B4D"], ["#a8321e", "Masala", "#A8321E"], ["#fff6e0", "Milk", "#FFF6E0"], ["#3e7b4f", "Elaichi", "#3E7B4F"]];
const WIRE = ["┌──────────────────────────────────────┐", "│ tapri                       [order]  │", "│ GIANT CHAI    [glass+steam]   Kadak, │",
  "│ (devanagari)                  ₹20    │", "│ ▬▬▬▬▬▬▬▬▬▬▬ menu ticker ▬▬▬▬▬▬▬▬▬▬▬ │", "└──────────────────────────────────────┘"];
function PlanCard({ sw, flip, type, wire, reject }: { sw: number[]; flip: number; type: number[]; wire: number; reject: number }) {
  const swap = flip >= .5, sx = Math.abs(1 - flip * 2);
  return <div className="plan">
    <h2>Design plan: a chai stall <em>frontend-design</em></h2>
    <h3>// color</h3>
    <div className="sw">{(swap ? FINAL : FIRST).map(([c, n, h], i) =>
      <div key={i} style={{ opacity: clamp(sw[i] * 3), transform: `translateY(${(1 - backOut(sw[i])) * 40}px) scaleX(${flip > 0 && flip < 1 ? sx : 1})` }}><i style={{ background: c }} />{n}<small>{h}</small></div>)}</div>
    <div className="reject" style={{ opacity: reject }}><i style={{ background: "#f4f1ea" }} /><i style={{ background: "#d97757" }} />First idea: cream + terracotta. Generic? Yes.<b style={{ opacity: swap ? 1 : 0 }}>Revised ✓</b></div>
    <h3>// type</h3>
    <div className="type">
      <div className="a" style={{ opacity: type[0], color: swap ? "#1c1b4d" : "#2b2a27" }}>चाय<small>ITF Devanagari</small></div>
      <div className="b" style={{ opacity: type[1], color: swap ? "#a8321e" : "#d97757" }}>Kadak<small>SignPainter</small></div>
      <div className="c" style={{ opacity: type[2] }}>₹20<small>Avenir Next Condensed</small></div>
    </div>
    <h3>// layout</h3>
    <div className="wire">{WIRE.map((l, i) => typed(l, wire * WIRE.length - i)).join("\n")}</div>
  </div>;
}
function DsCard({ r }: { r: number }) {
  const L = (i: number) => ({ opacity: clamp(r * 9 - i), transform: `translateY(${(1 - clamp(r * 9 - i)) * 10}px)` });
  return <div className="ds">
    <div className="hd"><i />ui-ux-pro-max · design system</div>
    <div className="t" style={L(0)}>Target: <b>Serenity Spa</b></div>
    <div className="cols">
      <div><div style={L(1)}><div className="k">PATTERN</div><div className="v">Hero-Centric + Social Proof</div></div>
        <div style={L(2)}><div className="k">STYLE</div><div className="v">Soft UI Evolution</div></div>
        <div style={L(3)}><div className="k">TYPOGRAPHY</div><div className="v">Cormorant Garamond / Montserrat</div></div></div>
      <div><div style={L(4)}><div className="k">COLORS</div>
        <div className="chips">{["#E8B4B8", "#A8D5BA", "#D4AF37", "#FFF5F5", "#2D3436"].map((c, i) => <div key={c} style={{ background: c, color: i === 4 ? "#fff" : undefined, opacity: clamp(r * 9 - 4 - i * .3) }}>{c}</div>)}</div></div>
        <div style={L(6)}><div className="k">AVOID</div><div className="avoid">✗ Bright neon colors &nbsp; ✗ Harsh animations<br />✗ AI purple/pink gradients</div></div></div>
    </div>
  </div>;
}

/** Big red "AI SLOP" stamp that slams down. */
function SlopStamp({ t, at }: { t: number; at: number }) {
  const u = clamp((t - at) / .28); if (u <= 0) return null;
  const s = 2.4 - 1.4 * out(u), shake = u >= 1 ? Math.sin((t - at) * 60) * Math.max(0, 1 - (t - at - .28) * 4) * 6 : 0;
  return <g opacity={clamp(u * 2)} transform={`translate(${540 + shake} 560) rotate(-11) scale(${s})`}>
    <rect x={-340} y={-110} width={680} height={200} rx={34} fill="#ffffffee" stroke={RED} strokeWidth={14} />
    <text x={0} y={46} textAnchor="middle" className="ad-m" fontSize={150} fill={RED} letterSpacing={-2}>AI SLOP</text>
  </g>;
}
function Dot({ x, y, n, t, at, good = 0 }: { x: number; y: number; n: string; t: number; at: number; good?: number }) {
  const u = clamp((t - at) / .35); if (u <= 0) return null;
  const c = good > .5 ? GREEN : RED;
  return <g transform={`translate(${x} ${y}) scale(${backOut(u)})`}>
    <circle r={44} fill={c} opacity={.25} />
    <circle r={32} fill={c} />
    <text y={12} textAnchor="middle" className="ad-m" fontSize={good > .5 ? 34 : 32} fill="#fff">{good > .5 ? "✓" : n}</text>
  </g>;
}
function Term({ x, y, w, h, title, children }: { x: number; y: number; w: number; h: number; title: string; children?: ReactNode }) {
  return <g>
    <rect x={x} y={y + 14} width={w} height={h} rx={26} fill="#000" opacity={.18} filter="url(#fe-blur)" />
    <rect x={x} y={y} width={w} height={h} rx={26} fill="#16151a" stroke="#2c2b31" strokeWidth={3} />
    <path d={`M ${x} ${y + 26} Q ${x} ${y} ${x + 26} ${y} L ${x + w - 26} ${y} Q ${x + w} ${y} ${x + w} ${y + 26} L ${x + w} ${y + 56} L ${x} ${y + 56} Z`} fill="#222127" />
    {["#ff5f57", "#febc2e", "#28c840"].map((c, i) => <circle key={c} cx={x + 32 + i * 28} cy={y + 28} r={9} fill={c} />)}
    <text x={x + w / 2} y={y + 37} textAnchor="middle" className="sd-mono" fontSize={20} fill="#8e8c96">{title}</text>
    {children}
  </g>;
}

export function FrontendDemoFrame({ timeline, frame }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const { segs, A, N, live } = useMemo(() => feKeyTimes(timeline), [timeline]);
  const t = frame / timeline.fps;
  const timed = timeline.beats[beatAt(timeline, frame)];
  const env = (mouthData as Record<string, number[]>)[timed.id] ?? [];
  const lf = frame - timed.startFrame;
  const raw = (env[lf] ?? 0) * .6 + (env[lf - 1] ?? 0) * .25 + (env[lf + 1] ?? 0) * .15;
  const mouth = clamp((raw - .12) / .7);

  const at = (key: string) => A[key];
  const dur = (key: string) => Math.max(.4, N[key] - A[key]);
  const P = (key: string, a = 0, b = 1) => clamp(((t - A[key]) / dur(key) - a) / (b - a));
  const T = (key: string, f: number) => A[key] + dur(key) * f;
  const current = live.reduce((acc, k) => t >= A[k] - .05 ? k : acc, live[0]);
  const idx = (k: string) => live.indexOf(k);
  const O = (from: string, to = from) => {
    const i = idx(current);
    return idx(from) >= 0 && i >= idx(from) && i <= idx(to) ? (idx(from) === 0 ? 1 : fade(t, A[from] - .05, .25)) : 0;
  };
  const is = (k: string) => current === k;
  const past = (k: string) => idx(current) >= idx(k);

  const cue = (key: string, dt: number, p: PoseName): [number, PoseName] | null => A[key] === Infinity ? null : [A[key] + dt, p];
  const cues = ([
    [0, "pointR"], cue("hook.0", 1.6, "shrug"), cue("hook.1", 0, "explain"),
    cue("list.0", 0, "pointR"), cue("list.1", 0, "one"), cue("list.1", 1.4, "two"), cue("list.2", 0, "three"), cue("list.2", 2, "shrug"),
    cue("fd.0", 0, "handsUp"), cue("fd.1", 0, "one"), cue("fd.1", 1.3, "two"), cue("fd.2", 0, "three"),
    cue("fd.3", 0, "pointR"), cue("fd.4", 0, "explain"), cue("fd.5", 0, "shrug"), cue("fd.5", 1.6, "thumb"),
    cue("promax.0", 0, "two"), cue("promax.0", 2.2, "handsUp"), cue("promax.1", 0, "explain"), cue("promax.2", 0, "pointR"),
    cue("vercel.0", 0, "three"), cue("vercel.1", 0, "explain"), cue("vercel.2", 0, "one"), cue("vercel.2", 1, "two"), cue("vercel.2", 2, "three"),
    cue("install.0", 0, "explain"), cue("install.1", 0, "pointR"), cue("install.2", 0, "explain"), cue("install.2", 3, "thumb"),
    cue("demo.0", 0, "pointR"), cue("demo.1", 0, "shrug"), cue("demo.2", 0, "handsUp"), cue("demo.2", 2.2, "pointR"),
    cue("cta.0", 0, "thumb"), cue("cta.1", 0, "handsUp"), cue("cta.2", 0, "one"), cue("cta.2", 1.4, "explain"), cue("cta.3", 0, "pointR"), cue("cta.4", 0, "wave"),
  ] as ([number, PoseName] | null)[]).filter((c): c is [number, PoseName] => !!c).sort((p, q) => p[0] - q[0]);

  const seg = segs.find((s) => t >= s.start && t < s.end + .25);
  let caption: ReactNode = null;
  if (seg) {
    const words = seg.text.split(" "), total = seg.text.length, p = clamp((t - seg.start) / Math.max(.3, seg.end - seg.start)) * total;
    let acc = 0, cur = 0;
    words.forEach((w, i) => { if (p >= acc) cur = i; acc += w.length + 1; });
    const g = Math.floor(cur / 3) * 3;
    caption = words.slice(g, g + 3).map((w, i) => <span key={g + i} className={g + i === cur ? "on" : g + i < cur ? "past" : ""}>{w}</span>);
  }

  // ---------- hook: three polished AI sites fly in and stack, then the stamp ----------
  const hookScene = () => {
    const fly = (st: number, fromX: number, fromY: number) => { const u = clamp((t - st) / .55); return { u, x: fromX + (540 - fromX) * out(u) }; };
    const wins: [string, () => ReactNode, number, number, number, number, number][] = [
      ["volt.dev", () => <Volt />, -.35, -700, 322, -3, 0], ["hearthandco.com", () => <Hearth />, .25, 1780, 542, 2, 0], ["nexora.ai", () => <Nexora />, .6, 540, 762, -1, 1]];
    const dim = is("hook.1") ? .35 + .65 * (1 - P("hook.1", 0, .25)) : 1;
    const doc = P("hook.1", .05, .35);
    return <g>
      <g opacity={dim}>{wins.map(([url, site, st, fx, cy, rot, fromBottom]) => {
        const { u, x } = fly(st, fx, cy);
        const y = fromBottom ? 1500 + (cy - 1500) * out(u) : cy;
        return u > 0 ? <Browser key={url} cx={fromBottom ? 540 : x} cy={y} w={900} vh={380} url={url} rot={rot * out(u)}>{site()}</Browser> : null;
      })}
        <SlopStamp t={t} at={T("hook.0", .82)} />
      </g>
      {doc > 0 && <g transform={`translate(0 ${(1 - out(doc)) * 500})`} opacity={clamp(doc * 3)}>
        <rect x={90} y={472} width={900} height={500} rx={30} fill="#fff" filter="url(#sd-shadow)" />
        <rect x={90} y={472} width={900} height={70} rx={30} fill="#f4f3ef" />
        <rect x={90} y={512} width={900} height={30} fill="#f4f3ef" />
        <text x={130} y={518} className="sd-mono" fontSize={25} fill="#57534e">anthropics/skills › frontend-design/<tspan fill={INK} fontWeight={800}>SKILL.md</tspan></text>
        <text x={130} y={600} className="sd-mono" fontSize={27} fill="#8a8580">## Process: plan, review, build</text>
        {(() => { const hl = P("hook.1", .3, .6); return <rect x={122} y={630} width={830 * out(hl)} height={58} rx={8} fill={NEON} />; })()}
        <text x={130} y={670} className="sd-mono" fontSize={27} fill={INK} fontWeight={800}>AI-generated design right now clusters</text>
        <text x={130} y={714} className="sd-mono" fontSize={27} fill={INK} fontWeight={800}>around some traits:</text>
        {[0, 1, 2, 3].map((i) => <g key={i}><text x={130} y={786 + i * 52} className="sd-mono" fontSize={27} fill="#8a8580">{i + 1}.</text>
          <rect x={172} y={766 + i * 52} width={[640, 520, 700, 460][i]} height={18} rx={9} fill="#e7e4dd" /></g>)}
      </g>}
    </g>;
  };

  // ---------- list: the tells, marked on a slop page ----------
  const listScene = () => {
    const L = 90, TOP = 220, k = 900 / 1280, S = (x: number, y: number): [number, number] => [L + x * k, TOP + 44 + y * k];
    const m: [string, [number, number], number, string, string?][] = [
      ["1", S(1160, 596), T("list.1", .05), "Cream background", "#f4f1ea"], ["2", S(290, 404), T("list.1", .42), "Claude's own orange", ORANGE],
      ["4", S(431, 634), T("list.2", .04), "Same cards, same shadow"], ["3", S(281, 159), T("list.2", .5), "ALL-CAPS label on top"]];
    const pulse = t > T("list.2", .04) && t < T("list.2", .5) ? (Math.sin((t - T("list.2", .04)) * 10) * .5 + .5) : 0;
    return <g>
      <Kicker text="ANTHROPIC'S OWN LIST" t={t} at={at("list.0")} />
      <Pop x={540} y={520} t={t} at={at("list.0")}><Browser cx={540} cy={TOP + 302} w={900} vh={560} url="hearthandco.com"><Hearth pulse={pulse} /></Browser></Pop>
      {m.map(([n, [x, y], a, label, sw], i) => <g key={n}>
        <Dot x={x} y={y} n={n} t={t} at={a} />
        {t > a && <g opacity={fade(t, a + .1)} transform={`translate(${i % 2 ? 560 : 70} ${i < 2 ? 878 : 948})`}>
          <circle cx={22} cy={-11} r={22} fill={RED} /><text x={22} y={-1} textAnchor="middle" className="ad-m" fontSize={24} fill="#fff">{n}</text>
          {sw && <rect x={54} y={-28} width={34} height={34} rx={8} fill={sw} stroke="#0003" strokeWidth={2} />}
          <text x={sw ? 98 : 56} y={0} className="ad-p" fontSize={29} fill={INK}>{label}</text>
        </g>}
      </g>)}
    </g>;
  };

  // ---------- fd: three skills, then frontend-design's plan ----------
  const fdScene = () => {
    if (is("fd.0")) return <g><Kicker text="FIX?" t={t} at={at("fd.0")} /><Big text="3 skills" t={t} at={at("fd.0")} size={210} y={640} /></g>;
    if (is("fd.1") || is("fd.2")) {
      const lit = [t > at("fd.1"), t > T("fd.1", .5), t > at("fd.2")];
      const icons: ReactNode[] = [
        <g key="a">{[["#f5b700", -40, -30], ["#e5322d", 30, -40], ["#2a9d4b", -20, 35], ["#4f7cff", 45, 25]].map(([c, x, y]) => <circle key={String(c)} cx={Number(x)} cy={Number(y)} r={30} fill={String(c)} />)}</g>,
        <g key="b" fill="none" stroke={NEON} strokeWidth={9}>{[[-62, -62], [6, -62], [-62, 6], [6, 6]].map(([x, y], i) => <rect key={i} x={x} y={y} width={56} height={56} rx={10} fill={i === 0 ? NEON : "none"} />)}</g>,
        <g key="c" fill="none" stroke={NEON} strokeWidth={11} strokeLinecap="round"><circle cx={-12} cy={-12} r={42} /><path d="M 18 18 L 58 58" /><path d="M -30 -12 L -16 2 L 8 -26" /></g>];
      return <g>
        <Kicker text="3 SKILLS" t={t} at={at("fd.1")} />
        {["TASTE", "SYSTEM", "REVIEW"].map((w, i) => <g key={w}>
          <Tile x={220 + i * 320} y={540} s={240} kind={lit[i] ? "neon" : "grey"} t={t} at={at("fd.1") - .3 + i * .1} k={i}>{icons[i]}</Tile>
          <text x={220 + i * 320} y={745} textAnchor="middle" className="ad-m" fontSize={50} fill={lit[i] ? INK : SOFT} opacity={fade(t, at("fd.1") - .1 + i * .1)}>{w}</text>
          <text x={220 + i * 320} y={805} textAnchor="middle" className="ad-p" fontSize={30} fill={SOFT} opacity={fade(t, at("fd.1") + i * .1)}>{["frontend-design", "ui-ux-pro-max", "web-design-guide…"][i]}</text>
        </g>)}
      </g>;
    }
    if (is("fd.3")) return <g>
      <Kicker text="SKILL 1 · TASTE" t={t} at={at("fd.3")} />
      <Pop x={540} y={560} t={t} at={at("fd.3")}>
        <rect x={110} y={380} width={860} height={380} rx={40} fill="#fff" filter="url(#sd-shadow)" />
        <rect x={150} y={420} width={100} height={100} rx={24} fill={INK} /><text x={200} y={492} textAnchor="middle" className="ad-m" fontSize={64} fill={NEON}>1</text>
        <text x={280} y={470} className="sd-mono" fontSize={58} fill={INK}>frontend-design</text>
        <text x={280} y={515} className="ad-p" fontSize={32} fill={SOFT}>by Anthropic · official plugin</text>
        <text x={150} y={620} className="ad-p" fontSize={40} fill={INK}>Job: distinctive, intentional design.</text>
        <text x={150} y={680} className="ad-p" fontSize={40} fill={INK}>No templated defaults.</text>
      </Pop>
    </g>;
    // fd.4 / fd.5: the plan card builds, gets called generic, then flips to the chai palette
    const s4 = at("fd.4"), flipU = clamp((t - T("fd.5", .62)) / .45);
    const sw = [0, 1, 2, 3, 4].map((i) => clamp((t - s4 - .1 - i * .12) / .4));
    const type = [0, 1, 2].map((i) => fade(t, T("fd.4", .35) + i * .15, .3));
    return <g>
      <Html x={137} y={218} w={960} h={910} s={.84}><PlanCard sw={sw} flip={flipU} type={type} wire={P("fd.4", .5, .95) + (past("fd.5") ? 1 : 0)} reject={past("fd.5") ? fade(t, T("fd.5", .3)) : 0} /></Html>
      {is("fd.5") && t < T("fd.5", .7) && <Stamp x={540} y={420} text="GENERIC?" t={t} at={T("fd.5", .38)} size={78} rot={-8} />}
    </g>;
  };

  // ---------- Pro Max: stars, the numbers, the design system and the spa ----------
  const promaxScene = () => {
    if (is("promax.0")) {
      const k = 159.8 * out(P("promax.0", .15, .8)), stars = k >= 159.75 ? "159.8K" : `${k.toFixed(1)}K`;
      return <g>
        <Kicker text="SKILL 2 · SYSTEM" t={t} at={at("promax.0")} />
        <Pop x={540} y={560} t={t} at={at("promax.0")}>
          <rect x={90} y={300} width={900} height={540} rx={34} fill="#0d1117" stroke="#30363d" strokeWidth={4} filter="url(#sd-shadow)" />
          <text x={140} y={384} className="sd-ui" fontSize={36} fill="#4493f8">nextlevelbuilder / <tspan className="sd-b">ui-ux-pro-max-skill</tspan></text>
          <text x={140} y={444} className="sd-ui" fontSize={29} fill="#9198a1">Design intelligence for professional UI/UX</text>
          <text x={540} y={660} textAnchor="middle" className="ad-m" fontSize={170} fill="#e3b341">★ {stars}</text>
          <text x={540} y={730} textAnchor="middle" className="sd-m" fontSize={32} fill="#9198a1">GitHub stars · 6 Dec 2026</text>
        </Pop>
        {Array.from({ length: 12 }, (_, i) => {
          const st = T("promax.0", .15 + (i % 6) * .1), u = (t - st) / .9; if (u <= 0 || u > 1) return null;
          return <text key={i} x={140 + ((i * 263) % 800)} y={880 - 70 * out(u)} textAnchor="middle" fontSize={40} fill="#e3b341" opacity={1 - u}>★</text>;
        })}
      </g>;
    }
    if (is("promax.1")) {
      const cols: [number, string, number, ReactNode][] = [[194, "color palettes", .02,
        <g key="p">{Array.from({ length: 12 }, (_, i) => <rect key={i} x={-75 + (i % 4) * 40} y={-58 + Math.floor(i / 4) * 40} width={32} height={32} rx={8}
          fill={["#e8b4b8", "#a8d5ba", "#d4af37", "#4f7cff", "#f5b700", "#1c1b4d", "#a8321e", "#3e7b4f", "#ff8a80", "#c6ff3d", "#8b5cf6", "#2d3436"][i]} />)}</g>],
        [74, "font pairings", .34, <g key="f"><text x={-36} y={22} textAnchor="middle" fontFamily="Didot" fontSize={76} fill={NEON}>Aa</text><text x={42} y={22} textAnchor="middle" fontFamily="Avenir Next" fontWeight={700} fontSize={64} fill="#fff">Aa</text></g>],
        [80, "UI styles", .62, <g key="s" fontFamily="Avenir Next" fontWeight={700} fontSize={19}>{["Glass", "Brutal", "Bento", "Clay"].map((w, i) =>
          <g key={w} transform={`translate(${i % 2 ? 40 : -40} ${-36 + Math.floor(i / 2) * 60})`}><rect x={-38} y={-20} width={76} height={40} rx={i === 1 ? 0 : 20} fill={i === 0 ? "#ffffff33" : i === 1 ? NEON : i === 2 ? "#4f7cff" : "#e8b4b8"} /><text y={7} textAnchor="middle" fill={i === 1 ? INK : "#fff"}>{w}</text></g>)}</g>]];
      return <g>
        <Kicker text="INSIDE PRO MAX" t={t} at={at("promax.1")} />
        {cols.map(([n, label, f, icon], i) => { const a = T("promax.1", f), x = 200 + i * 340; return <g key={label}>
          <Tile x={x} y={450} s={230} t={t} at={a} k={i}>{icon}</Tile>
          <text x={x} y={700} textAnchor="middle" className="ad-m" fontSize={120} fill={INK} opacity={fade(t, a)}>{Math.round(n * out(clamp((t - a) / .7)))}</text>
          <text x={x} y={770} textAnchor="middle" className="ad-p" fontSize={36} fill={SOFT} opacity={fade(t, a + .1)}>{label}</text>
        </g>; })}
      </g>;
    }
    const r = P("promax.2", 0, .55), grow = clamp((t - T("promax.2", .35)) / .6);
    return <g>
      <Html x={156} y={212} w={960} h={400} s={.8}><DsCard r={r} /></Html>
      <text x={540} y={580} textAnchor="middle" className="ad-m" fontSize={50} fill={INK} opacity={grow}>↓</text>
      {grow > 0 && <Browser cx={540} cy={788} w={860} vh={340} url="serenity.spa" s={.6 + .4 * backOut(grow)} o={clamp(grow * 3)}><Spa t={t} /></Browser>}
      {grow > 0 && <g opacity={grow}><rect x={928} y={22} width={118} height={44} rx={10} fill={INK} /><text x={987} y={53} textAnchor="middle" className="ad-m" fontSize={22} fill="#fff" letterSpacing={2}>DEMO</text></g>}
    </g>;
  };

  // ---------- Vercel: review in file:line ----------
  const vercelScene = () => {
    if (is("vercel.0")) return <g>
      <Kicker text="SKILL 3 · REVIEW" t={t} at={at("vercel.0")} />
      <Pop x={540} y={560} t={t} at={at("vercel.0")}>
        <rect x={110} y={380} width={860} height={360} rx={40} fill="#000" filter="url(#sd-shadow)" />
        <text x={160} y={460} className="sd-mono" fontSize={30} fill="#8f8f8f">vercel-labs / agent-skills</text>
        <text x={160} y={545} className="sd-mono" fontSize={52} fill="#fff">web-design-guidelines</text>
        <text x={160} y={620} className="ad-p" fontSize={32} fill="#a1a1a1">Reviews UI code against the</text>
        <text x={160} y={666} className="ad-p" fontSize={32} fill="#a1a1a1">Web Interface Guidelines</text>
      </Pop>
    </g>;
    const lines: [string, string][] = [["src/Nav.tsx:42", "outline-none, no focus-visible"], ["src/Hero.tsx:18", "<img> missing alt"], ["src/Cta.tsx:9", "vague label \"Continue\""]];
    const v1 = past("vercel.2") ? 1 : P("vercel.1", .15, .95);
    const hot = is("vercel.2") ? Math.min(2, Math.floor(P("vercel.2") * 3.2)) : -1;
    return <g>
      <Kicker text="REVIEW, LINE BY LINE" t={t} at={at("vercel.1")} />
      <Term x={70} y={225} w={940} h={420} title="claude — web-design-guidelines">
        <text x={110} y={330} className="sd-mono" fontSize={26} fill="#d7d5de"><tspan fill={ORANGE}>&gt; </tspan>{typed("review my UI in src/", P("vercel.1", 0, .2))}</text>
        {lines.map(([f, msg], i) => { const u = clamp(v1 * 3 - i); return u > 0 ? <g key={f}>
          {hot === i && <rect x={92} y={372 + i * 66} width={896} height={56} rx={10} fill="#ffffff14" />}
          <circle cx={118} cy={400 + i * 66} r={9} fill={RED} />
          <text x={140} y={410 + i * 66} className="sd-mono" fontSize={25} fill="#7cc4ff">{typed(f, u * 2)}</text>
          <text x={380} y={410 + i * 66} className="sd-mono" fontSize={25} fill="#ffb4a8">{typed(msg, u * 2 - .6)}</text>
        </g> : null; })}
        {v1 >= 1 && <text x={110} y={610} className="sd-mono" fontSize={24} fill="#8e8c96">3 issues found</text>}
      </Term>
      {is("vercel.2") && <g>
        {[0, 1, 2].map((i) => { const x = 200 + i * 340, on = hot >= i, a = T("vercel.2", [.02, .36, .68][i]); return <Pop key={i} x={x} y={820} t={t} at={a}>
          <rect x={x - 150} y={690} width={300} height={260} rx={28} fill="#fff" stroke={hot === i ? RED : "#e4e2dc"} strokeWidth={hot === i ? 6 : 3} />
          {i === 0 && <g><rect x={x - 90} y={760} width={180} height={64} rx={32} fill={INK} /><text x={x} y={802} textAnchor="middle" className="ad-p" fontSize={28} fill="#fff">Order</text>
            <rect x={x - 102} y={748} width={204} height={88} rx={44} fill="none" stroke="#4f7cff" strokeWidth={5} strokeDasharray="10 8" opacity={on ? .25 + .75 * (Math.sin(t * 8) * .5 + .5) : 0} /></g>}
          {i === 1 && <g><rect x={x - 80} y={740} width={160} height={110} rx={14} fill="#eceae4" /><path d={`M ${x - 60} ${830} L ${x - 15} ${785} L ${x + 15} ${815} L ${x + 35} ${795} L ${x + 60} ${830} Z`} fill="#c9c5bb" /><circle cx={x + 40} cy={765} r={12} fill="#c9c5bb" />
            <rect x={x - 46} y={830} width={92} height={36} rx={8} fill={RED} /><text x={x} y={856} textAnchor="middle" className="sd-mono" fontSize={20} fill="#fff">alt=?</text></g>}
          {i === 2 && <g><rect x={x - 100} y={740} width={200} height={56} rx={28} fill="#e4e2dc" /><text x={x} y={777} textAnchor="middle" className="ad-p" fontSize={26} fill={SOFT}>Continue</text>
            <line x1={x - 90} y1={768} x2={x + 90} y2={768} stroke={RED} strokeWidth={5} opacity={on ? 1 : 0} />
            <rect x={x - 100} y={812} width={200} height={56} rx={28} fill={INK} opacity={on ? 1 : 0} /><text x={x} y={849} textAnchor="middle" className="ad-p" fontSize={25} fill="#fff" opacity={on ? 1 : 0}>Save changes</text></g>}
          <text x={x} y={930} textAnchor="middle" className="ad-p" fontSize={30} fill={INK}>{["Focus state", "Image alt", "Button label"][i]}</text>
        </Pop>; })}
      </g>}
    </g>;
  };

  // ---------- install: Claude Code commands ----------
  const installScene = () => {
    const rows: [string, string, number, number, string][] = [
      ["> ", "/plugin install frontend-design@claude-plugins-official", T("install.1", .02), T("install.1", .5), "frontend-design"],
      ["> ", "/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill", T("install.2", .0), T("install.2", .22), ""],
      ["> ", "/plugin install ui-ux-pro-max@ui-ux-pro-max-skill", T("install.2", .24), T("install.2", .42), "ui-ux-pro-max"],
      ["$ ", "npx skills add vercel-labs/agent-skills \\", T("install.2", .5), T("install.2", .68), ""],
      ["  ", "  --skill web-design-guidelines", T("install.2", .68), T("install.2", .82), "web-design-guidelines"]];
    let y = 330;
    return <g>
      <Kicker text="INSTALL · CLAUDE CODE" t={t} at={at("install.0")} />
      <Pop x={540} y={560} t={t} at={at("install.0")}>
        <Term x={60} y={225} w={960} h={600} title="claude code">
          <text x={100} y={300} className="sd-mono" fontSize={22} fill={ORANGE}>✻ <tspan fill="#d7d5de">Welcome to Claude Code</tspan></text>
          {rows.map(([p, cmd, a, z, done], i) => {
            const yy = y + 34 + i * 76 + (i >= 1 ? 20 : 0) + (i >= 3 ? 20 : 0); const u = clamp((t - a) / Math.max(.2, z - a));
            return t > a ? <g key={i}>
              <text x={100} y={yy} className="sd-mono" fontSize={22} fill="#e8e6ef"><tspan fill={p.trim() === ">" ? ORANGE : "#7cc4ff"}>{p}</tspan>{typed(cmd, u)}</text>
              {done && u >= 1 && <text x={100} y={yy + 34} className="sd-mono" fontSize={21} fill="#5fd38d" opacity={fade(t, z + .05)}>✓ Installed {done}</text>}
            </g> : null;
          })}
        </Term>
      </Pop>
      {([["frontend-design", T("install.1", .55)], ["ui-ux-pro-max", T("install.2", .45)], ["web-design-guidelines", T("install.2", .86)]] as [string, number][]).map(([w, a], i) =>
        <Pill key={w} x={[200, 500, 840][i]} y={905} text={`${w} ✓`} size={22} t={t} at={a} />)}
    </g>;
  };

  // ---------- demo: same prompt, before vs after, the build, the pull-back ----------
  const BIG = { cx: 540, cy: 222 + 322 }, FIN = { cx: 600, cy: 200 + 302, s: .9375 };
  const pull = () => past("cta.0") ? 1 : is("demo.2") ? ease(clamp((t - T("demo.2", .66)) / .55)) : 0;
  const demoScene = () => {
    if (is("demo.0")) return <g>
      <Kicker text="SAME PROMPT" t={t} at={at("demo.0")} />
      <Pop x={540} y={560} t={t} at={at("demo.0")}>
        <rect x={90} y={440} width={900} height={250} rx={36} fill="#fff" stroke="#e3dfd3" strokeWidth={4} filter="url(#sd-shadow)" />
        <text x={140} y={530} className="ad-p" fontSize={44} fill={INK}>{typed("Build a landing page", P("demo.0", .08, .32))}</text>
        <text x={140} y={592} className="ad-p" fontSize={44} fill={INK}>{typed("for my chai cafe", P("demo.0", .32, .52))}{Math.floor(t * 3) % 2 ? "|" : ""}</text>
        <circle cx={920} cy={640} r={30} fill={ORANGE} /><path d="M 920 654 L 920 626 M 908 638 L 920 626 L 932 638" stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Pop>
      {[["Without skills", "#2b2b2b", "#fff"], ["With skills", NEON, INK]].map(([w, bg, c], i) => <Pop key={w} x={[310, 770][i]} y={820} t={t} at={T("demo.0", .6 + i * .12)}>
        <rect x={[310, 770][i] - 190} y={775} width={380} height={86} rx={43} fill={bg} /><text x={[310, 770][i]} y={832} textAnchor="middle" className="ad-m" fontSize={38} fill={c}>{w}</text></Pop>)}
    </g>;
    const pu = pull(), cx = BIG.cx + (FIN.cx - BIG.cx) * pu, cy = BIG.cy + (FIN.cy - BIG.cy) * pu, s = 1 + (FIN.s - 1) * pu;
    const wipe = is("demo.1") ? 0 : clamp((t - at("demo.2")) / .55);
    const b = is("demo.1") ? 0 : clamp((t - at("demo.2") - .15) / 2.6);
    const ph = past("cta.0") ? 1 : clamp((t - T("demo.2", .78)) / .5);
    return <g>
      <Pop x={540} y={540} t={t} at={at("demo.1")} d={.35}>
        <Browser cx={cx} cy={cy} w={960} vh={600} s={s} url={wipe > .5 ? "tapri.in" : "chaicafe.com"}>
          <Chai0 />
          {wipe > 0 && <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(1 - out(wipe)) * 100}% 0 0)` }}><Tapri b={b} t={t} t0={at("demo.2") + 1.8} /></div>}
          {wipe > 0 && wipe < 1 && <div style={{ position: "absolute", top: 0, bottom: 0, left: `${out(wipe) * 100}%`, width: 46, marginLeft: -23, background: `linear-gradient(90deg, ${HALDI}, #fff6e0, ${HALDI})`, boxShadow: `0 0 60px ${HALDI}` }} />}
        </Browser>
      </Pop>
      {is("demo.1") && <Pop x={260} y={905} t={t} at={T("demo.1", .25)}><rect x={90} y={862} width={360} height={80} rx={18} fill="#2b2b2b" /><text x={270} y={916} textAnchor="middle" className="ad-m" fontSize={36} fill="#fff">✗ Without skills</text></Pop>}
      {is("demo.2") && pu < .5 && <Pop x={260} y={905} t={t} at={T("demo.2", .12)}><g opacity={1 - pu * 2}><rect x={90} y={862} width={330} height={80} rx={18} fill={NEON} stroke={INK} strokeWidth={4} /><text x={255} y={916} textAnchor="middle" className="ad-m" fontSize={36} fill={INK}>✓ With skills</text></g></Pop>}
      <Phone x={34} y={512} k={.5} o={clamp(ph * 2)} dx={-(1 - out(ph)) * 300}><TapriM t={t} /></Phone>
      {!is("demo.1") && ([["Haldi", HALDI], ["Kettle ink", KINK], ["Masala", MASALA], ["Elaichi", "#3e7b4f"]] as [string, string][]).map(([n, c], i) => {
        const a = T("demo.2", .84) + i * .08; if (!is("demo.2") || t < a) return null;
        const x = 300 + (i % 2) * 340, y = 860 + Math.floor(i / 2) * 76;
        return <Pop key={n} x={x + 140} y={y} t={t} at={a}><rect x={x} y={y - 32} width={300} height={64} rx={32} fill="#fff" filter="url(#sd-shadow)" /><circle cx={x + 34} cy={y} r={22} fill={c} />
          <text x={x + 70} y={y + 12} className="ad-p" fontSize={32} fill={INK}>{n}</text></Pop>;
      })}
      {is("demo.2") && <g opacity={fade(t, T("demo.2", .1))}><rect x={928} y={130} width={118} height={44} rx={10} fill={INK} /><text x={987} y={161} textAnchor="middle" className="ad-m" fontSize={22} fill="#fff" letterSpacing={2}>DEMO</text></g>}
    </g>;
  };

  // ---------- cta: review dots, the wow line, the rule, Comment FRONTEND ----------
  const ctaScene = () => {
    if (is("cta.0") || is("cta.1")) {
      const S = (x: number, y: number): [number, number] => [FIN.cx + (x * .75 - 480) * FIN.s, FIN.cy + (44 + y * .75 - 322) * FIN.s];
      const spots: [number, number][] = [[1110, 77], [695, 470], [984, 647]];
      return <g>
        {is("cta.0") && spots.map(([x, y], i) => { const [X, Y] = S(x, y); return <Dot key={i} x={X} y={Y} n={String(i + 1)} t={t} at={at("cta.0") - .1 + i * .08} good={t > T("cta.0", [.25, .48, .7][i]) ? 1 : 0} />; })}
        {is("cta.0") && <Pop x={660} y={890} t={t} at={T("cta.0", .1)}>
          <rect x={300} y={846} width={720} height={92} rx={24} fill={INK} />
          <text x={340} y={906} className="sd-mono" fontSize={30} fill="#fff">review: <tspan fill={t > T("cta.0", .7) ? "#5fd38d" : "#ff8a80"}>{t > T("cta.0", .7) ? "0 issues ✓" : t > T("cta.0", .48) ? "1 issue" : t > T("cta.0", .25) ? "2 issues" : "3 issues"}</tspan></text>
        </Pop>}
        {is("cta.1") && <g>
          <Marker x={660} y={900} text="designed, not generated" t={t} at={at("cta.1")} size={44} />
        </g>}
      </g>;
    }
    if (is("cta.2")) return <g>
      <Kicker text="THE RULE" t={t} at={at("cta.2")} />
      <Tile x={300} y={500} s={230} t={t} at={at("cta.2") + .05}><text y={30} textAnchor="middle" className="ad-m" fontSize={84} fill={NEON}>{"</>"}</text></Tile>
      <text x={300} y={700} textAnchor="middle" className="ad-m" fontSize={52} fill={INK} opacity={fade(t, at("cta.2") + .15)}>CODE ✓</text>
      <text x={540} y={530} textAnchor="middle" className="ad-m" fontSize={110} fill={SOFT} opacity={fade(t, T("cta.2", .3))}>+</text>
      <Tile x={780} y={500} s={230} t={t} at={T("cta.2", .45)} k={1}><g>{[["#f5b700", -38, -28], ["#e5322d", 30, -38], ["#2a9d4b", -18, 34], ["#4f7cff", 42, 24]].map(([c, x, y]) => <circle key={String(c)} cx={Number(x)} cy={Number(y)} r={28} fill={String(c)} />)}</g></Tile>
      <text x={780} y={700} textAnchor="middle" className="ad-m" fontSize={52} fill={INK} opacity={fade(t, T("cta.2", .55))}>TASTE</text>
      <Marker x={780} y={820} text="= skill" t={t} at={T("cta.2", .7)} size={64} />
    </g>;
    const pulse = 1 + Math.sin(t * 6) * .03;
    return <g>
      <text x={540} y={330} textAnchor="middle" className="ad-m" fontSize={110} fill={INK} opacity={fade(t, at("cta.3"))}>Comment</text>
      <Pop x={540} y={500} t={t} at={at("cta.3") + .15}>
        <g transform={`translate(540 500) scale(${pulse}) translate(-540 -500)`}>
          <rect x={110} y={400} width={860} height={200} rx={100} fill={HALDI} stroke={KINK} strokeWidth={8} />
          <text x={540} y={540} textAnchor="middle" className="ad-m" fontSize={124} fill={KINK} letterSpacing={4}>FRONTEND</text>
        </g>
      </Pop>
      <Pill x={540} y={710} text="3 skill links + install guide" size={38} t={t} at={T("cta.3", .3)} />
      <Pop x={540} y={850} t={t} at={is("cta.4") ? at("cta.4") : T("cta.3", .7)}>
        <g transform="translate(400 850)"><path d="M -40 0 L 44 -36 L 20 40 L 6 10 Z" fill={INK} /><path d="M 6 10 L 44 -36" stroke="#fff" strokeWidth={4} /></g>
        <text x={470} y={872} className="ad-m" fontSize={64} fill={INK}>in your DM</text>
      </Pop>
    </g>;
  };

  const sceneRanges: [string, string, () => ReactNode][] = [["hook.0", "hook.1", hookScene], ["list.0", "list.2", listScene], ["fd.0", "fd.5", fdScene],
    ["promax.0", "promax.2", promaxScene], ["vercel.0", "vercel.2", vercelScene], ["install.0", "install.2", installScene],
    ["demo.0", "cta.1", demoScene], ["cta.0", "cta.4", ctaScene]];

  return <article id="reel-frame" className="reel ad sd fe">
    <svg className="en-svg" viewBox="0 0 1080 1920" role="img" aria-label="A cartoon developer with glasses, a beard and a blue sudoengineer.ai tee explains why AI-built websites look the same, using Anthropic's own list of AI design tells, then shows three Claude skills (frontend-design, UI UX Pro Max and Vercel's web-design-guidelines), how to install them, and a demo where the same chai cafe prompt becomes a distinctive page.">
      <defs>
        <filter id="glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="fe-blur" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur stdDeviation="14" /></filter>
        <filter id="sd-shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#000" floodOpacity=".18" /></filter>
      </defs>
      {sceneRanges.map(([from, to, draw]) => { const o = O(from, to); return o > 0 ? <g key={from} opacity={o}>{draw()}</g> : null; })}
      <Puppet cues={cues} t={t} mouth={mouth} x={-65} y={-28} scale={1.12} />
    </svg>
    <div className="ad-cap"><p>{caption}</p></div>
    <div className="ad-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
  </article>;
}
