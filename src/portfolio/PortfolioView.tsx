import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { createPortfolioScene, portfolioHTML, type PortfolioScene } from "./portfolioScene";
import "@fontsource/outfit/300.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "./portfolio.css";

const HTML = portfolioHTML();
const clamp = (v: number) => Math.min(1, Math.max(0, v));

/** The real 3D portfolio page (canvas + HTML layer) at w x h CSS px, driven frame by frame by the reel. */
export function PortfolioView({ w, h, t, scroll = 0, mx = 0, my = 0, lite = false, quality = "normal", pr = 1, style }: {
  w: number; h: number; t: number; scroll?: number; mx?: number; my?: number; lite?: boolean; quality?: "normal" | "slow"; pr?: number; style?: CSSProperties;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<PortfolioScene | null>(null);
  useLayoutEffect(() => {
    scene.current = createPortfolioScene(canvas.current!, { lite, quality });
    return () => { scene.current?.dispose(); scene.current = null; };
  }, [lite, quality]);
  useLayoutEffect(() => {
    scene.current!.resize(w, h, pr);
    scene.current!.draw({ t, scroll, mx, my });
  });
  return <div className="pf" style={{ width: w, height: h, ...style }}>
    <canvas ref={canvas} className="pf-gl" />
    <div className="pf-layer" style={{ transform: `translateY(${-clamp(scroll) * 2 * h}px)` }} dangerouslySetInnerHTML={{ __html: HTML }} />
  </div>;
}
