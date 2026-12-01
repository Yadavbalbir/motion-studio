/** Instagram handle of the creator (verified). YouTube stays @sudoengineer. */
export const INSTAGRAM_HANDLE = "sudoengineer.ai";

// Scalloped badge outline: 32 points alternating between two radii around (12, 12).
const SCALLOP = Array.from({ length: 32 }, (_, i) => {
  const r = i % 2 ? 10.3 : 11.8, a = (i / 32) * Math.PI * 2 - Math.PI / 2;
  return `${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`;
}).join(" ");

/** The blue verified tick shown after the handle; sized in em so it follows the text it sits next to. */
export function VerifiedBadge({ size = ".9em" }: { size?: string }) {
  return <svg className="verified-badge" viewBox="0 0 24 24" width={size} height={size} aria-label="Verified"
    style={{ display: "inline-block", verticalAlign: "-0.12em", marginLeft: ".25em", flex: "none" }}>
    <polygon points={SCALLOP} fill="#0095F6" />
    <path d="M7.4 12.4l3.1 3.1 6.1-6.4" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
