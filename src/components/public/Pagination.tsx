import Link from "next/link";
import { publicCopy as t } from "@/content/public";
import { pagePath } from "@/lib/seo";

/** Accessible pager with real links (crawlable), `rel` hints and aria-current. */
export function Pagination({ path, page, pages }: { path: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2);
  return (
    <nav className="tl-pager" aria-label={t.pagination.label}>
      {page > 1 ? <Link rel="prev" href={pagePath(path, page - 1)}>{t.pagination.previous}</Link> : <span aria-hidden="true" className="tl-pager-off">{t.pagination.previous}</span>}
      <ol>
        {nums.map((n, i) => (
          <li key={n}>{i > 0 && n - nums[i - 1] > 1 ? <span aria-hidden="true">…</span> : null}<Link href={pagePath(path, n)} aria-current={n === page ? "page" : undefined} aria-label={t.pagination.page(n)}>{n}</Link></li>
        ))}
      </ol>
      {page < pages ? <Link rel="next" href={pagePath(path, page + 1)}>{t.pagination.next}</Link> : <span aria-hidden="true" className="tl-pager-off">{t.pagination.next}</span>}
    </nav>
  );
}
