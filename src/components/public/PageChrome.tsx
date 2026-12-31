import { Masthead, NavBar, SiteFooter } from "@/components/trendline";
import { SiteBanners } from "@/components/public/SiteBanners";
import { SAMPLE, site } from "@/config/site";
import { publicCopy } from "@/content/public";
import { getHomeContent } from "@/lib/home";
import { getHomeFeed } from "@/lib/home-feed";

const t = publicCopy.chrome;

/**
 * The page frame every public page uses: top bar, masthead, main navigation, trending ticker and year banner, footer.
 * Renders `<main id="main">` around its children; the page owns the single h1. `active` is the href of a nav item, for pages
 * whose address does not already say which section they belong to. `banner`: "big" on the home page, "none" on the year page.
 */
export async function PageChrome({ active, banner = "slim", children }: { active?: string; banner?: "big" | "slim" | "none"; children: React.ReactNode }) {
  const [c, f] = await Promise.all([getHomeContent(), getHomeFeed()]);
  return (
    <div className="tl-page">
      <div className="tl-container">
        <div className="tl-topbar">
          <time>{c.editionDate}</time>
          <span>{t.updated}</span>
        </div>
        <Masthead name={site.name} date={site.tagline} edition={t.edition} updated={site.editionLabel} stat={{ value: String(f.topicsTrending), label: t.topics }} />
        <NavBar items={site.nav} active={site.nav.find((n) => n.href === active)?.label} />
        {SAMPLE ? <p className="tl-sample-note">{t.sample}</p> : null}
        {banner === "none" ? null : <SiteBanners big={banner === "big"} />}
        <main id="main">{children}</main>
        <SiteFooter name={site.name} links={site.footer} note={site.footerNote} />
      </div>
    </div>
  );
}
