import { Fragment, ReactNode } from "react";

/**
 * Lesson bodies come back from the generator as plain text — usually a short
 * paragraph, sometimes light markdown (headings, bullets, **bold**). This
 * renders either shape with a real typographic hierarchy so a heading never
 * reads like body copy.
 */

type Block =
  | { kind: "heading"; level: 2 | 3; text: string }
  | { kind: "para"; text: string }
  | { kind: "bullets"; items: string[]; ordered?: boolean };

const HEADING_RE = /^(#{1,4})\s+(.*)$/;
const BULLET_RE = /^\s*([-*•])\s+(.*)$/;
const ORDERED_RE = /^\s*(\d+)[.)]\s+(.*)$/;

/** A short line ending in a colon reads as a label, not a sentence. */
function isLabelHeading(line: string) {
  return line.length <= 80 && /:$/.test(line.trim()) && !/[.!?]/.test(line.slice(0, -1));
}

/* Generated bodies often arrive as one unbroken block of prose. Reading a wall
   of 500 words is the complaint; splitting it on sentence boundaries into
   paragraph-sized runs costs nothing and loses no content. */
const MAX_PARA_CHARS = 340;
/* Deliberately lookbehind-free — Safari < 16.4 throws on those at parse time. */
const SENTENCE_RE = /[^.!?]+(?:[.!?]+["')\]]*|$)/g;

function splitSentences(text: string): string[] {
  return (text.match(SENTENCE_RE) ?? [text]).map((s) => s.trim()).filter(Boolean);
}

/** Group a long run of prose into ~2-4 sentence paragraphs. */
function paragraphize(text: string): string[] {
  if (text.length <= MAX_PARA_CHARS) return [text];
  const sentences = splitSentences(text);
  if (sentences.length < 2) return [text];

  const out: string[] = [];
  let buf: string[] = [];
  let len = 0;
  for (const s of sentences) {
    buf.push(s);
    len += s.length + 1;
    if (len >= MAX_PARA_CHARS && buf.length >= 2) {
      out.push(buf.join(" "));
      buf = [];
      len = 0;
    }
  }
  if (buf.length) {
    // Never leave a single orphan sentence hanging as its own paragraph.
    if (buf.length === 1 && out.length) out[out.length - 1] += ` ${buf[0]}`;
    else out.push(buf.join(" "));
  }
  return out;
}

export function parseBlocks(body: string): Block[] {
  const blocks: Block[] = [];
  const chunks = body.replace(/\r\n/g, "\n").split(/\n{2,}/);

  for (const chunk of chunks) {
    const lines = chunk.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim() !== "");
    if (!lines.length) continue;

    let buffer: string[] = [];
    const flush = () => {
      if (!buffer.length) return;
      for (const para of paragraphize(buffer.join(" "))) {
        blocks.push({ kind: "para", text: para });
      }
      buffer = [];
    };

    let bullets: string[] = [];
    let ordered = false;
    const flushBullets = () => {
      if (!bullets.length) return;
      blocks.push({ kind: "bullets", items: bullets, ordered });
      bullets = [];
    };

    for (const line of lines) {
      const h = HEADING_RE.exec(line);
      const b = BULLET_RE.exec(line);
      const o = ORDERED_RE.exec(line);

      if (h) {
        flush(); flushBullets();
        blocks.push({ kind: "heading", level: h[1].length <= 2 ? 2 : 3, text: h[2].trim() });
      } else if (b || o) {
        flush();
        ordered = !!o;
        bullets.push((b ? b[2] : o![2]).trim());
      } else if (isLabelHeading(line)) {
        flush(); flushBullets();
        blocks.push({ kind: "heading", level: 3, text: line.trim().replace(/:$/, "") });
      } else {
        flushBullets();
        buffer.push(line.trim());
      }
    }
    flush();
    flushBullets();
  }

  return blocks;
}

/** Inline markdown: **bold** and `code`. */
function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (/^\*\*[^*]+\*\*$/.test(p)) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (/^`[^`]+`$/.test(p)) return <code key={i} className="prose-code">{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

export function LessonBody({ body }: { body: string }) {
  if (!body?.trim()) {
    return <p className="prose-empty">This lesson has no written content yet.</p>;
  }
  const blocks = parseBlocks(body);

  return (
    <div className="prose">
      {blocks.map((b, i) => {
        if (b.kind === "heading") {
          return b.level === 2
            ? <h4 key={i} className="prose-h2">{inline(b.text)}</h4>
            : <h5 key={i} className="prose-h3">{inline(b.text)}</h5>;
        }
        if (b.kind === "bullets") {
          const items = b.items.map((it, j) => <li key={j}>{inline(it)}</li>);
          return b.ordered
            ? <ol key={i} className="prose-list">{items}</ol>
            : <ul key={i} className="prose-list">{items}</ul>;
        }
        return <p key={i}>{inline(b.text)}</p>;
      })}
    </div>
  );
}
