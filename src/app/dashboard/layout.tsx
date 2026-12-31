import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { admin } from "@/content/admin";
import { adminSample } from "@/lib/auth";

/** Says on every admin screen that the data is invented, while no API is set. Read per request, from the server's own settings. */
async function SampleNotice() {
  await connection();
  return adminSample() ? <p className="tl-adm-sample" role="note">{admin.sample}</p> : null;
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <div className="tl-admin" lang="en"><Suspense fallback={null}><SampleNotice /></Suspense>{children}</div>;
}
