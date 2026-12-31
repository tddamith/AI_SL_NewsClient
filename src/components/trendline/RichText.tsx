"use client";

import { useEffect, useRef } from "react";
import { seo as t } from "@/content/seo";

/**
 * Local extension (client): a small rich text editor (contenteditable + toolbar). No dependency.
 * Everything that leaves the editor goes through `sanitizeClient`: pasted or typed HTML is parsed in an inert document (DOMParser never runs scripts or
 * handlers) and rebuilt from an allow-list, so the preview can never execute pasted markup. The server sanitises again on save.
 */
const TAGS = new Set(["p", "h2", "h3", "ul", "ol", "li", "strong", "em", "a", "blockquote", "br"]);
const RENAME: Record<string, string> = { b: "strong", i: "em", div: "p" };
const DROP_WITH_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "template", "noscript", "svg", "math", "head", "title"]);

function esc(s: string) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

export function sanitizeClient(html: string): string {
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return esc(node.textContent ?? "");
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as HTMLElement;
    let tag = el.tagName.toLowerCase();
    if (DROP_WITH_CONTENT.has(tag)) return "";
    tag = RENAME[tag] ?? tag;
    const inner = Array.from(el.childNodes).map(walk).join("");
    if (!TAGS.has(tag)) return inner;                         // unknown tag: keep its text, drop the markup
    if (tag === "br") return "<br>";
    if (tag === "a") {
      const href = el.getAttribute("href") ?? "";
      return /^https?:\/\//i.test(href.trim()) ? `<a href="${esc(href.trim())}" rel="noopener noreferrer nofollow">${inner}</a>` : inner;
    }
    return `<${tag}>${inner}</${tag}>`;
  };
  const out = Array.from(doc.body.childNodes).map(walk).join("").trim();
  // bare text at the top level becomes a paragraph
  return out && !/^<(p|h2|h3|ul|ol|blockquote)/.test(out) ? `<p>${out}</p>` : out;
}

const BUTTONS: { label: keyof typeof t.editor.toolbar; cmd: string; arg?: string; text: string }[] = [
  { label: "bold", cmd: "bold", text: "B" }, { label: "italic", cmd: "italic", text: "I" }, { label: "ul", cmd: "insertUnorderedList", text: "• List" },
  { label: "ol", cmd: "insertOrderedList", text: "1. List" }, { label: "quote", cmd: "formatBlock", arg: "blockquote", text: "❝" }, { label: "paragraph", cmd: "formatBlock", arg: "p", text: "¶" },
];

export function RichText({ value, onChange, label, minHeight = 120 }: { value: string; onChange: (html: string) => void; label: string; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef<string>("");

  // Write the value in only when it was changed from outside (load, save, regenerate); typing must not reset the caret.
  useEffect(() => {
    if (ref.current && value !== last.current) { ref.current.innerHTML = value; last.current = value; }
  }, [value]);

  const emit = () => {
    if (!ref.current) return;
    const clean = sanitizeClient(ref.current.innerHTML);
    last.current = clean;
    onChange(clean);
  };
  const run = (cmd: string, arg?: string) => { ref.current?.focus(); document.execCommand(cmd, false, arg); emit(); };
  const link = () => {
    const url = window.prompt(t.editor.toolbar.linkPrompt, "https://");
    if (url && /^https?:\/\//i.test(url.trim())) run("createLink", url.trim());
  };

  return (
    <div className="tl-rt">
      <div className="tl-rt-bar" role="toolbar" aria-label={`${label}: formatting`}>
        {BUTTONS.map((b) => <button key={b.label} type="button" className="tl-kw-btn" aria-label={t.editor.toolbar[b.label]} title={t.editor.toolbar[b.label]} onMouseDown={(e) => e.preventDefault()} onClick={() => run(b.cmd, b.arg)}>{b.text}</button>)}
        <button type="button" className="tl-kw-btn" aria-label={t.editor.toolbar.link} title={t.editor.toolbar.link} onMouseDown={(e) => e.preventDefault()} onClick={link}>🔗</button>
      </div>
      <div ref={ref} className="tl-rt-area tl-prose" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} style={{ minHeight }}
        onInput={emit} onBlur={emit} onPaste={(e) => {
          e.preventDefault();                                   // paste as sanitised HTML (or plain text), never raw clipboard markup
          const html = e.clipboardData.getData("text/html");
          const clean = html ? sanitizeClient(html) : `<p>${esc(e.clipboardData.getData("text/plain"))}</p>`;
          document.execCommand("insertHTML", false, clean);
          emit();
        }} />
    </div>
  );
}
