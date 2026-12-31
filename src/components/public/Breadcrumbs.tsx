import Link from "next/link";
import { publicCopy } from "@/content/public";

/** The trail under the header. The home page is added first; the last item is the current page. */
export function Breadcrumbs({ items }: { items: { name: string; path?: string }[] }) {
  const all = [{ name: publicCopy.breadcrumb.home, path: "/" }, ...items];
  return (
    <nav aria-label={publicCopy.breadcrumb.label} className="tl-crumbs-nav">
      <ol className="tl-crumbs">
        {all.map((c, i) => <li key={c.name} aria-current={i === all.length - 1 ? "page" : undefined}>{c.path && i < all.length - 1 ? <Link href={c.path}>{c.name}</Link> : c.name}</li>)}
      </ol>
    </nav>
  );
}
