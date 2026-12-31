"use client";

import { useActionState, useEffect, useRef } from "react";
import { uploadJob, type UploadJobResult } from "@/app/dashboard/jobs/actions";

const field = { display: "flex", flexDirection: "column" as const, gap: 6 };
const input = { padding: "9px 12px", border: "1px solid var(--tl-rule-soft)", borderRadius: 6, font: "400 15px/1.4 var(--tl-font-sans)" };

async function submit(_prev: UploadJobResult | null, formData: FormData): Promise<UploadJobResult> {
  return uploadJob(formData);
}

/** Publish one government job vacancy: title, department, dates, the notice PDF, and (optional) its application form PDF — to S3 (src/lib/jobs-s3.ts via src/app/dashboard/jobs/actions.ts). Clears the form on success. */
export function JobUploadForm() {
  const [result, action, pending] = useActionState(submit, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (result?.ok) formRef.current?.reset();
  }, [result]);

  return (
    <form
      ref={formRef}
      action={action}
      style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-end", padding: 20, border: "1px solid var(--tl-rule-soft)", borderRadius: 10 }}
    >
      <div style={field}>
        <label htmlFor="job-title" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Job title</label>
        <input id="job-title" name="title" type="text" placeholder="Development Officer" required style={{ ...input, width: 240 }} />
      </div>
      <div style={field}>
        <label htmlFor="job-department" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Department</label>
        <input id="job-department" name="department" type="text" placeholder="Ministry of Public Administration" required style={{ ...input, width: 260 }} />
      </div>
      <div style={field}>
        <label htmlFor="job-published" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Published date</label>
        <input id="job-published" name="publishedDate" type="date" required style={input} />
      </div>
      <div style={field}>
        <label htmlFor="job-closing" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Closing date</label>
        <input id="job-closing" name="closingDate" type="date" required style={input} />
      </div>
      <div style={field}>
        <label htmlFor="job-notice" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Notice PDF</label>
        <input id="job-notice" name="notice" type="file" accept="application/pdf" required />
      </div>
      <div style={field}>
        <label htmlFor="job-application" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Application form PDF (optional)</label>
        <input id="job-application" name="application" type="file" accept="application/pdf" />
      </div>
      <button type="submit" disabled={pending} className="tl-btn tl-btn-solid" style={{ padding: "10px 20px" }}>
        {pending ? "Uploading…" : "Publish"}
      </button>
      {result ? (
        <p role="status" style={{ margin: 0, width: "100%", color: result.ok ? "var(--tl-brand-ink)" : "var(--tl-live)", font: "600 14px/1.4 var(--tl-font-sans)" }}>
          {result.ok ? "Published." : result.error}
        </p>
      ) : null}
    </form>
  );
}
