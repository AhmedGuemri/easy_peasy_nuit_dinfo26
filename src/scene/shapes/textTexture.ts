import * as THREE from 'three';

const FAMILIES = {
  serif: "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
  sans: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  chalk: "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive",
  /** Squared, technical look (Bahnschrift ships with Windows 10/11). */
  tech: "'Bahnschrift', 'DIN Alternate', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
  mono: "'Cascadia Mono', 'Consolas', 'SF Mono', Menlo, monospace",
};

export interface TextLine {
  text: string;
  /** Font size in canvas pixels. */
  size: number;
  style?: 'italic' | 'normal';
  weight?: number;
  color?: string;
  family?: keyof typeof FAMILIES;
  /** Keep the line on one row, shrinking the font until it fits, instead of wrapping. */
  fit?: boolean;
  /** Extra space after this line, in canvas pixels. */
  gap?: number;
}

export interface TextCard {
  width: number;
  height: number;
  /** A colour, or two colours for a diagonal gradient. */
  background: string | [string, string];
  lines: TextLine[];
  padding?: number;
  align?: 'left' | 'center';
  valign?: 'top' | 'middle';
  /** Light offset under the text, so it reads as cut into metal. */
  engraved?: boolean;
  /** Faint horizontal lines over everything, like a screen (a CSS colour, e.g. 'rgba(120,200,255,0.06)'). */
  scanlines?: string;
}

const fontOf = (l: TextLine) => `${l.style ?? 'normal'} ${l.weight ?? 400} ${l.size}px ${FAMILIES[l.family ?? 'serif']}`;

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    const next = row ? `${row} ${word}` : word;
    if (row && ctx.measureText(next).width > maxWidth) {
      rows.push(row);
      row = word;
    } else row = next;
  }
  if (row) rows.push(row);
  return rows;
}

/** Renders text onto a canvas texture, so labels need no font files. Text wraps to the card width. */
export function makeTextTexture(card: TextCard): THREE.CanvasTexture {
  const { width: w, height: h } = card;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  if (Array.isArray(card.background)) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, card.background[0]);
    g.addColorStop(1, card.background[1]);
    ctx.fillStyle = g;
  } else ctx.fillStyle = card.background;
  ctx.fillRect(0, 0, w, h);

  const pad = card.padding ?? 32;
  const rows: { text: string; line: TextLine; last: boolean }[] = [];
  for (const original of card.lines) {
    const line = { ...original };
    ctx.font = fontOf(line);
    if (line.fit) {
      while (line.size > 8 && ctx.measureText(line.text).width > w - pad * 2) {
        line.size = Math.floor(line.size * 0.92);
        ctx.font = fontOf(line);
      }
    }
    const wrapped = line.fit ? [line.text] : wrap(ctx, line.text, w - pad * 2);
    wrapped.forEach((text, i) => rows.push({ text, line, last: i === wrapped.length - 1 }));
  }
  const rowHeight = (r: (typeof rows)[number]) => r.line.size * 1.22 + (r.last ? (r.line.gap ?? 0) : 0);
  const total = rows.reduce((sum, r) => sum + rowHeight(r), 0) - (rows.at(-1)?.line.gap ?? 0);

  ctx.textBaseline = 'top';
  ctx.textAlign = card.align === 'center' ? 'center' : 'left';
  const x = card.align === 'center' ? w / 2 : pad;
  let y = card.valign === 'middle' ? (h - total) / 2 : pad;
  for (const r of rows) {
    ctx.font = fontOf(r.line);
    if (card.engraved) {
      ctx.fillStyle = 'rgba(255, 238, 200, 0.55)';
      ctx.fillText(r.text, x + 2, y + 2);
    }
    ctx.fillStyle = r.line.color ?? '#1d1a16';
    ctx.fillText(r.text, x, y);
    y += rowHeight(r);
  }

  if (card.scanlines) {
    ctx.fillStyle = card.scanlines;
    for (let row = 0; row < h; row += 4) ctx.fillRect(0, row, w, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
