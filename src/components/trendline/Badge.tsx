import type { FixtureTeam } from "./types";

const TONES = ["trend", "sport", "fresh", "sky", "navy"] as const;

/** Round team/section badge (internal). Tone is derived from the name when not given, so it stays stable. */
export function Badge({ name, short, tone, logo }: { name: string; short?: string; tone?: FixtureTeam["tone"]; logo?: string }) {
  if (logo) return <img className="tl-badge" src={logo} alt="" width={28} height={28} />; // eslint-disable-line @next/next/no-img-element
  const s = short ?? (name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2) || name.slice(0, 2));
  let k = 0;
  for (let i = 0; i < name.length; i++) k = (k * 31 + name.charCodeAt(i)) >>> 0;
  return <span className={`tl-badge tl-badge-${tone ?? TONES[k % TONES.length]}`} aria-hidden="true">{s.toUpperCase()}</span>;
}
