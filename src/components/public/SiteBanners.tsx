import Link from "next/link";
import { AdSlot, Ticker } from "@/components/trendline";
import { getHomeContent } from "@/lib/home";
import { getHomeFeed } from "@/lib/home-feed";

const SHOW_BREAKING = false;

/** Breaking strip: the newest editor-flagged story (last 12 h), else the editorial home feed's banner (hidden after 24 h). */
async function getBreakingStrip() {
  const [c, f] = await Promise.all([getHomeContent(), getHomeFeed()]);
  const flagged = f.breaking[0];
  if (flagged?.href) return { label: "උණුසුම්", title: flagged.title, href: flagged.href, ago: flagged.date || "මේ දැන්" };
  if (c.breaking && c.breakingAgo) return { label: "උණුසුම්", title: c.breaking.title, href: c.breaking.href, ago: c.breakingAgo };
  // nothing flagged: keep the strip on with the top story of the hour, labelled honestly as trending
  const top = f.left[0] ?? f.latest[0];
  return top?.href ? { label: "දැන් ජනප්‍රිය", title: top.title, href: top.href, ago: top.date || "මේ දැන්" } : null;
}

/**
 * Trending-worldwide ticker, then an ad slot, then the breaking strip, shown under the nav on every page. This is the
 * single highest-viewability spot on the site (above the fold, every page), so it carries the top ad: a billboard on
 * the home page (`big`), a leaderboard elsewhere, each paired with a mobile-banner for small screens (AdSlot/CSS
 * rules pick the right one per breakpoint). The strip falls back to the top story, labelled "දැන් ජනප්‍රිය".
 */
export async function SiteBanners({ big = false }: { big?: boolean }) {
  // Breaking strip hidden on every page for now: set SHOW_BREAKING to true to bring it back.
  const [strip, feed] = await Promise.all([SHOW_BREAKING ? getBreakingStrip() : null, getHomeFeed()]);
  return (
    <>
      {feed.ticker.length ? <div className="tl-ticker-wrap"><Ticker tone="trend" label="දැන් ජනප්‍රිය" items={feed.ticker} /></div> : null}
      <div className="tl-top-ad">
        <AdSlot size={big ? "billboard" : "leaderboard"} id={big ? "home-top" : "top"} />
        <AdSlot size="mobile-banner" id={big ? "home-top-m" : "top-m"} />
      </div>
      {strip ? (
        <section className="tl-breaking" aria-label="උණුසුම් පුවත්">
          <span className="tl-kicker tl-kicker-live">{strip.label}</span>
          <Link href={strip.href}>{strip.title}</Link>
          <span className="tl-breaking-time">{strip.ago}</span>
        </section>
      ) : null}
    </>
  );
}
