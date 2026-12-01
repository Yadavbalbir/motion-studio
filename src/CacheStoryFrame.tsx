import { useLayoutEffect, useMemo, useRef } from "react";
import { Shot, pop } from "./motion/Kinetic";
import { NewsHook } from "./motion/NewsHook";
import { Count, Dateline, EndCard, ProofCard, SeriesCard, silentSegment } from "./motion/Story";
import { HEIGHT, WIDTH, type MotionScene } from "./motion/core";
import { beatAt, type Timeline } from "./model";
import { createCacheScene } from "./CacheStoryScene";
import { cacheCues, cacheSet } from "./cacheStoryModel";
import "./motion/motion.css";
import "./distributedMotion.css";
import "./openclawMotion.css";

const DAY = 7;
const PROOF = "/proof/caching/";
const VALVE = "Valve · Update on Christmas Issues · 30 Dec 2015";

export function CacheStoryFrame({ timeline, frame, guides = false }: { timeline: Timeline; frame: number; guides?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<MotionScene | null>(null);
  const c = useMemo(() => cacheCues(timeline), [timeline]);
  const t = frame / timeline.fps;
  useLayoutEffect(() => {
    if (!canvas.current) throw new Error("Motion canvas is missing.");
    scene.current = createCacheScene(canvas.current, c);
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [c]);
  useLayoutEffect(() => { scene.current!.draw(t); }, [t]);

  const index = beatAt(timeline, frame);
  const timed = timeline.beats[index];
  const local = frame - timed.startFrame;
  const caption = timed.captions?.find((cue) => local >= cue.startFrame && local < cue.endFrame)?.text ??
    (timed.captions ? "" : silentSegment(timeline.reel.beats[index].captionSegments, local / timed.durationFrames / .9));
  const grain = Math.floor(frame * 7.31) % 97;
  const cuts = [c.what, c.fb, c.back, c.rule];
  const flash = cuts.reduce((m, at) => Math.max(m, t >= at && t < at + .12 ? 1 - (t - at) / .12 : 0), 0);
  const dim = [[c.billions + .3, c.without - .1], [c.attack + .3, c.rules - .1], [c.wrong + .3, c.page - .1], [c.count + .3, c.rule - .1]].some(([a, b]) => t > a && t < b);
  const set = cacheSet(c, t);
  const ends = c.ask - .05;

  return <article id="reel-frame" className={`reel motion-reel ds-motion oc-motion ${set === 0 ? "ol-day" : "motion-dark"}`}>
    <canvas ref={canvas} className="motion-canvas" width={WIDTH} height={HEIGHT} role="img"
      aria-label="Original 3D motion graphic about caching: on Christmas morning a gamer's store account page shows someone else's details; a request travels slowly to a database until a cache next to the server answers instantly (hit) or fetches and stores a copy (miss); a wall of cache absorbs a storm of requests; a store's shared edge cache wrongly stores user A's account page and serves it to user B; the fix puts the user in the cache key." />
    <div className="motion-vignette" />
    <div className="oc-dim" style={{ opacity: dim ? .35 : 0 }} />

    {/* 1 · hook */}
    <Dateline t={t} at={-.4} until={c.hack - .05} text="25 DEC 2015 · CHRISTMAS SUBAH" />
    <NewsHook t={t} at={-.4} until={c.hack - .05} title="Account Kisi Aur Ka" emoji="😳" y={220}
      proof={{ stat: "34k", label: "users", credit: "Valve" }} />

    {/* 2 · twist + Day card */}
    <Shot t={t} at={c.hack + .05} until={c.tag - .05}>
      <strong>Hacker <em>nahi</em>.</strong><strong>Caching ki <em>galti</em>.</strong>
    </Shot>
    <SeriesCard t={t} at={c.tag} until={c.what - .05} day={DAY} platform="youtube" />

    {/* 3 · what a cache is */}
    <Shot t={t} at={c.what + .05} until={c.slow - .05}>
      <small>PEHLE SAMJHO</small><strong>Cache <em>kya hai</em>?</strong>
    </Shot>
    <Shot t={t} at={c.slow + .05} until={c.copy - .05}>
      <small>HAR REQUEST PE</small><strong>Database = <em>slow</em> 🐢</strong>
    </Shot>
    <Shot t={t} at={c.copy + .05} until={c.req - .05} className="oc-flow">
      <small>JO BAAR BAAR MAANGA JAAYE</small><strong>Copy, <em>memory</em> mein ⚡</strong>
    </Shot>

    {/* 4 · hit and miss */}
    <Shot t={t} at={c.hit + .05} until={c.miss - .05}>
      <strong>Cache <em>hit</em> ✓</strong>
      <span className="motion-pill oc-pill" style={pop(t, c.hit + .3)}>TURANT JAWAB</span>
    </Shot>
    <Shot t={t} at={c.miss + .05} until={c.again - .05} className="oc-flow">
      <small>CACHE MISS ✗</small><strong>DB <em>→</em> cache <em>→</em> aap</strong>
    </Shot>
    <Shot t={t} at={c.again + .05} until={c.fb - .05}>
      <small>AGLI BAAR</small><strong>Seedha <em>cache</em> ⚡</strong>
    </Shot>

    {/* 5 · scale */}
    <Shot t={t} at={c.fb + .05} until={c.without - .05} className="oc-count">
      <small>FACEBOOK · MEMCACHE</small><strong><em>Billions</em>/sec</strong>
    </Shot>
    <ProofCard t={t} at={c.billions + .3} until={c.without} src={PROOF + "usenix.png"} credit="Scaling Memcache at Facebook · USENIX NSDI 2013" mark={[0, 56, 92, 80]} y={1150} />
    <Shot t={t} at={c.without + .05} until={c.back - .05}>
      <small>BINA CACHE KE</small><strong>Database <em>💥</em></strong>
    </Shot>

    {/* 6 · Steam */}
    <Dateline t={t} at={c.back} until={c.page - .05} text="25 DEC 2015 · STEAM STORE" />
    <Shot t={t} at={c.attack + .05} until={c.rules - .05} className="oc-count">
      <small>DoS ATTACK · TRAFFIC</small><strong><em>+2000%</em></strong>
    </Shot>
    <ProofCard t={t} at={c.attack + .4} until={c.rules} src={PROOF + "valve-2000.png"} credit={VALVE} mark={[42, 4, 100, 96]} y={1200} />
    <Shot t={t} at={c.rules + .05} until={c.wrong - .05}>
      <strong>Naye <em>caching rules</em></strong>
    </Shot>
    <Shot t={t} at={c.wrong + .05} until={c.page - .05} className="oc-flow">
      <small>GALAT CONFIG</small><strong>Logged-in pages bhi <em>cache</em> ✗</strong>
    </Shot>
    <ProofCard t={t} at={c.wrong + .4} until={c.page} src={PROOF + "valve-config.png"} credit={VALVE} mark={[0, 36, 100, 96]} y={1200} />

    {/* 7 · leak */}
    <Shot t={t} at={c.page + .05} until={c.userB - .05} className="oc-flow">
      <small>AAPKA PERSONAL PAGE</small><strong>Shared <em>cache</em> mein</strong>
    </Shot>
    <Shot t={t} at={c.userB + .05} until={c.count - .05} className="oc-flow">
      <small>AGLA USER · CACHE HIT</small><strong>Mila <em>aapka</em> page 😳</strong>
    </Shot>
    <Dateline t={t} at={c.count} until={c.rule - .05} text="11:50 → 13:20 PST · ~1.5 GHANTE" />
    <Shot t={t} at={c.count + .05} until={c.rule - .05} className="oc-count">
      <small>PAGES EXPOSED (MAY HAVE BEEN SEEN)</small><strong><em>~<Count t={t} at={c.count} to={34000} length={1.2} /></em></strong>
    </Shot>
    <ProofCard t={t} at={c.count + .4} until={c.rule} src={PROOF + "valve-34k.png"} credit={VALVE} mark={[0, 36, 100, 96]} y={1180} />

    {/* 8 · rule */}
    <Shot t={t} at={c.rule + .05} until={ends - .05} className="ol-three">
      <small>RULE</small>
      {[["① Public data: cache ✓", c.rule], ["② Personal: shared cache ✗", c.rule + .6], ["③ Cache key = page + user ID", c.key]].map(([text, at]) =>
        <div key={text as string} className="ws-rule" style={pop(t, (at as number) + .1)}><span>{text}</span></div>)}
    </Shot>

    <EndCard t={t} at={ends} follow={c.sub} kicker="COMMENT KARO" question={<>Kisi aur ka <em>data</em> dekha?</>} ask="💬 Comment karo" footer={`DAY ${DAY} · DECODING SYSTEM DESIGN`} platform="youtube" />

    {(set === 0 || set === 3) && t < ends && <div className="ds-note oc-note">ILLUSTRATIVE RECREATION · GENERIC STORE</div>}
    <div className="oc-flash" style={{ opacity: flash * .2 }} />
    <div className={`motion-caption motion-caption-bold ${caption && t < ends ? "" : "motion-caption-gap"}`}><p>{caption}</p></div>
    <div className="motion-progress"><i style={{ width: `${(frame + 1) / timeline.totalFrames * 100}%` }} /></div>
    <div className="motion-grain" style={{ backgroundPosition: `${grain * 3}px ${grain * 5}px` }} />
    {timeline.silent && <div className="preview-watermark">STORYBOARD / NO VOICE</div>}
    {guides && <div className="safe-guide"><span>CONSERVATIVE UI-SAFE AREA</span></div>}
  </article>;
}
