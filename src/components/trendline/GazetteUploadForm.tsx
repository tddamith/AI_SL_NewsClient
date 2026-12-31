"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { uploadGazette, type UploadGazetteResult } from "@/app/dashboard/gazette/actions";

const LANGUAGES = [{ value: "SINHALA", label: "Sinhala" }, { value: "TAMIL", label: "Tamil" }, { value: "ENGLISH", label: "English" }];

const field = { display: "flex", flexDirection: "column" as const, gap: 6 };
const input = { padding: "9px 12px", border: "1px solid var(--tl-rule-soft)", borderRadius: 6, font: "400 15px/1.4 var(--tl-font-sans)" };

async function submit(_prev: UploadGazetteResult | null, formData: FormData): Promise<UploadGazetteResult> {
  return uploadGazette(formData);
}

/** Publish one gazette (src/lib/gazette-s3.ts via src/app/dashboard/gazette/actions.ts), either by uploading its
 * PDF to S3 or by pasting a direct link to one hosted elsewhere. Clears the form on success. */
export function GazetteUploadForm() {
  const [result, action, pending] = useActionState(submit, null);
  const [mode, setMode] = useState<"file" | "link">("file");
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
      <div style={{ ...field, flexBasis: "100%" }}>
        <span style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Source</span>
        <div style={{ display: "flex", gap: 16 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 6, font: "400 14px/1.4 var(--tl-font-sans)" }}>
            <input type="radio" name="mode" value="file" checked={mode === "file"} onChange={() => setMode("file")} /> Upload a PDF
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: 6, font: "400 14px/1.4 var(--tl-font-sans)" }}>
            <input type="radio" name="mode" value="link" checked={mode === "link"} onChange={() => setMode("link")} /> Link to a PDF
          </label>
        </div>
      </div>
      <div style={field}>
        <label htmlFor="gz-date" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Date</label>
        <input id="gz-date" name="date" type="date" required style={input} />
      </div>
      <div style={field}>
        <label htmlFor="gz-number" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Gazette number</label>
        <input id="gz-number" name="number" type="text" placeholder="2222/35" required style={{ ...input, width: 160 }} />
      </div>
      <div style={field}>
        <label htmlFor="gz-language" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Language</label>
        <select id="gz-language" name="language" required style={input}>
          {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
      </div>
      {mode === "file" ? (
        <div style={field}>
          <label htmlFor="gz-file" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>PDF file</label>
          <input key="file" id="gz-file" name="file" type="file" accept="application/pdf" required />
        </div>
      ) : (
        <div style={field}>
          <label htmlFor="gz-url" style={{ font: "600 13px/1.4 var(--tl-font-sans)" }}>Link to the PDF</label>
          <input key="url" id="gz-url" name="url" type="url" placeholder="https://documents.gov.lk/…" required style={{ ...input, width: 320 }} />
        </div>
      )}
      <button type="submit" disabled={pending} className="tl-btn tl-btn-solid" style={{ padding: "10px 20px" }}>
        {pending ? (mode === "file" ? "Uploading…" : "Fetching…") : mode === "file" ? "Upload" : "Fetch and publish"}
      </button>
      {result ? (
        <p role="status" style={{ margin: 0, width: "100%", color: result.ok ? "var(--tl-brand-ink)" : "var(--tl-live)", font: "600 14px/1.4 var(--tl-font-sans)" }}>
          {result.ok ? (result.note ?? "Published.") : result.error}
        </p>
      ) : null}
    </form>
  );
}
