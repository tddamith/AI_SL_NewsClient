/** Small Sinhala text helpers shared by the feeds and pages. */
const HOUR = 3_600_000;

/** A length of time: "විනාඩි 12", "පැය 3", "දින 2". */
export const span = (ms: number) => {
  const m = Math.max(1, Math.round(ms / 60_000));
  return m < 60 ? `විනාඩි ${m}` : ms < 48 * HOUR ? `පැය ${Math.floor(m / 60)}` : `දින ${Math.floor(ms / (24 * HOUR))}`;
};

/** "පැය 3කට පෙර" from a span. */
export const before = (s: string) => (s ? `${s}කට පෙර` : "");

export const searches = (label: string | null | undefined) => (label ? `සෙවුම් ${label}` : "");

/** For matching typed text: Sinhala words can be typed with or without the invisible joiner (U+200D). */
export const plain = (s: string) => s.normalize("NFC").replace(/[\u200b-\u200d]/g, "").toLowerCase();
