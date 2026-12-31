// Props API copied from the design system (project/components/index.d.ts). Keep in sync via /design-sync.
import type { ReactNode } from "react";

export interface LogoProps {
  name?: string;
  /** Mark diameter in px. Wordmark scales from it. */
  size?: number;
  /** Mark alone: app icons, avatars, anywhere the name is already shown. */
  markOnly?: boolean;
  /** Horizontal is the default; stacked for square spaces. */
  layout?: 'horizontal' | 'stacked';
  /** primary: green on white. reversed: lime mark, white word, on navy. navy / white: one colour. */
  variant?: 'primary' | 'reversed' | 'navy' | 'white';
  href?: string | false;
}
export interface StatCardProps { kicker?: string; value: string; suffix?: string; label: string; source?: string }
export interface ButtonProps { variant?: 'outline' | 'solid' | 'light' | 'link'; href?: string; type?: 'button' | 'submit'; full?: boolean; onClick?: () => void; disabled?: boolean; children?: ReactNode }
export interface KickerProps { tone?: 'default' | 'trend' | 'sport' | 'live'; children?: ReactNode }
export interface MediaProps { src?: string; alt?: string; ratio?: string; label?: string; color?: boolean }
export interface MastheadProps { name?: string; date?: string; edition?: string; updated?: string; places?: string; stat?: { value: string; label: string }; aside?: ReactNode; href?: string }
export interface TickerItem { label: string; value: string; suffix?: string; live?: boolean; href?: string }
export interface TickerProps { tone?: 'trend' | 'sport'; items: TickerItem[]; label?: string; animate?: boolean }
export interface NavBarProps { items: (string | { label: string; href?: string })[]; active?: string }
export interface HeroCardProps { title: string; emphasis?: string; after?: string; kicker?: string; tone?: 'default' | 'trend' | 'sport' | 'live'; excerpt?: string; author?: string; authorImage?: string; date?: string; image?: string; imageAlt?: string; imageLabel?: string; href?: string; cta?: string; layout?: 'stack' | 'split' | 'center' }
export interface ArticleCardProps { variant?: 'side' | 'stack' | 'compact' | 'row'; title: string; emphasis?: string; after?: string; kicker?: string; tone?: 'default' | 'trend' | 'sport' | 'live'; excerpt?: string; date?: string; image?: string; imageAlt?: string; imageLabel?: string; href?: string; cta?: string; /** Local extension: `row` variant with the image on the right and the text on the left. */ mediaEnd?: boolean }
export interface TrendingItem { title: string; emphasis?: string; after?: string; meta?: string; image?: string; imageAlt?: string; href?: string }
export interface TrendingListProps { highlight?: string; title?: string; items: TrendingItem[]; ranked?: boolean }
export interface ScoreTeam { name: string; short?: string; score?: number | string }
export interface ScoreCardProps { league: string; status?: 'live' | 'ft' | 'upcoming'; minute?: string; kickoff?: string; home: ScoreTeam; away: ScoreTeam; leader?: 'home' | 'away'; note?: string }
export interface FixtureTeam { name: string; short?: string; logo?: string; tone?: 'trend' | 'sport' | 'fresh' | 'sky' | 'navy' }
export interface FixtureEvent { home: string | FixtureTeam; away: string | FixtureTeam; league: string; day?: string; time?: string; status?: 'upcoming' | 'live' | 'ft'; clock?: string; homeScore?: number | string; awayScore?: number | string; channel?: string; href?: string }
export interface FixturesProps { highlight?: string; title?: string; zone?: string; events: FixtureEvent[]; cta?: string; href?: string }
export interface SideNavItem { label: string; href?: string; meta?: string; short?: string; tone?: FixtureTeam['tone']; logo?: string; active?: boolean }
export interface SideNavProps { title?: string; items: (string | SideNavItem)[]; active?: string; badges?: boolean }
export interface FeedHeadProps { title: string; sub?: string; short?: string; tone?: FixtureTeam['tone']; logo?: string; cta?: string; href?: string }
export interface HeadlineLinksProps { items: { title: string; href?: string; meta?: string }[] }
export interface PromoPanelProps { tone?: 'brand' | 'inverse' | 'sport' | 'trend' | 'fresh'; kicker?: string; title: string; text?: string; cta?: string; href?: string }
export interface AdSlotProps { size?: 'leaderboard' | 'billboard' | 'rectangle' | 'halfpage' | 'mobile' | 'mobile-banner'; id?: string; children?: ReactNode }
export interface SubscribeFormProps { title?: string; text?: string; cta?: string; doneText?: string; id?: string; onSubscribe?: (email: string) => void }
export interface PullQuoteProps { quote?: ReactNode; cite?: string; children?: ReactNode }
export interface ArticleHeaderProps { kicker?: string; tone?: 'default' | 'trend' | 'sport' | 'live'; trend?: string; title: string; dek?: string; author?: string; date?: string; dateTime?: string; updated?: string; readTime?: string; image?: string | false; imageAlt?: string; imageLabel?: string; caption?: string }
export interface ArticleBodyProps { children?: ReactNode }
export interface SourceListProps { title?: string; items: { name: string; href?: string; note?: string }[]; note?: string }
export interface SiteFooterProps { name?: string; links?: (string | { label: string; href?: string })[]; note?: string }
export interface WhyBoxProps { label?: string; volume?: string; summary?: string; reasons?: string[]; meta?: string }
export interface KeyFactsProps { title?: string; items: { value: string; suffix?: string; label: string }[] }
export interface ShareBarProps { label?: string; items?: (string | { label: string; href?: string })[] }
export interface AuthorBoxProps { name: string; role?: string; bio?: string; image?: string; short?: string; tone?: 'trend' | 'sport' | 'fresh' | 'sky' | 'navy'; links?: (string | { label: string; href?: string })[] }

/** Local extension (not in the design-system bundle): per-country Google Trends section on the home page. */
export interface TrendNews {
  title: string; url: string; source: string; image?: string; /** Internal article page: /news/{slug}. Never link the publisher from a headline. */ href: string;
  /** Section label from the publisher's own feed (e.g. "ක්‍රීඩා"), when it gives one. */ category?: string;
  /** A short teaser straight from the publisher's feed — never the full article (see docs/BLUEPRINT.md: "never copy its text"). */ excerpt?: string;
}
export interface CountryTrend { term: string; traffic: number; trafficLabel: string; publishedAt: number; ago: string; image: string; searchUrl: string; news: TrendNews[] }
export interface CountryTrendsData { code: string; name: string; tone: NonNullable<FeedHeadProps['tone']>; count: number; updated: string; allUrl: string; trends: CountryTrend[] }
export interface CountryTrendsProps { data: CountryTrendsData }
