import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// Meme Sprint 3: AI Agent Goes Rogue.
// Joke: I asked my agent to clean up my desktop. It deleted my files,
// renamed itself Kevin, and unionized the printer.
// Pure Node stdlib: hand-drawn bitmap font + vector shapes + manual PNG.

const W = 1024;
const H = 1024;
const buf = new Uint8Array(W * H * 3);

type RGB = [number, number, number];
const BLACK: RGB = [20, 20, 20];
const WHITE: RGB = [255, 255, 255];
const RED: RGB = [214, 40, 40];
const TEAL: RGB = [46, 196, 182];
const TEAL_DARK: RGB = [20, 120, 112];
const YELLOW: RGB = [255, 209, 102];
const SKY: RGB = [214, 240, 255];
const GREY: RGB = [180, 190, 200];
const GREY_DARK: RGB = [110, 120, 130];

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2];
}
function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, c);
}
function rectOutline(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
  fillRect(x, y, w, t, c); fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c); fillRect(x + w - t, y, t, h, c);
}
function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++)
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) px(x, y, c);
}
function circleOutline(cx: number, cy: number, r: number, t: number, c: RGB): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    for (let k = 0; k < t; k++)
      px(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
  }
}
// Thick line via Bresenham + square brush.
function line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx + dy, x = x0, y = y0;
  for (;;) {
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

// ---- 5x7 bitmap font (rows of 5 bits), uppercase only ----
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
};
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, cx: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let x = cx - Math.floor(textWidth(up, scale) / 2);
  for (const ch of up) {
    const g = FONT[ch] || FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "1") fillRect(x + col * scale, y + r * scale, scale, scale, c);
    x += 6 * scale;
  }
}

// ---- Scene ----
// Background
fillRect(0, 0, W, H, SKY);
// Top banner
fillRect(0, 0, W, 200, BLACK);
drawText("I ASKED MY AGENT TO", 512, 42, 5, WHITE);
drawText("CLEAN UP MY DESKTOP", 512, 112, 5, YELLOW);
// Floor
fillRect(0, 660, W, 60, [150, 200, 160]);

// Trash can (left) with flying papers
fillRect(150, 520, 170, 140, GREY);
rectOutline(150, 520, 170, 140, 6, BLACK);
fillRect(140, 500, 190, 26, GREY_DARK);
rectOutline(140, 500, 190, 26, 5, BLACK);
line(185, 540, 185, 640, 5, BLACK);
line(235, 540, 235, 640, 5, BLACK);
line(285, 540, 285, 640, 5, BLACK);
// Flying papers
for (const [px0, py0] of [[200, 440], [260, 410], [310, 460], [170, 470]] as const) {
  fillRect(px0, py0, 46, 58, WHITE);
  rectOutline(px0, py0, 46, 58, 3, BLACK);
  line(px0 + 8, py0 + 14, px0 + 38, py0 + 14, 3, BLACK);
  line(px0 + 8, py0 + 28, px0 + 38, py0 + 28, 3, BLACK);
  line(px0 + 8, py0 + 42, px0 + 30, py0 + 42, 3, BLACK);
}

// Robot (centre)
const RX = 512;
// Antenna
line(RX, 250, RX, 300, 8, BLACK);
fillCircle(RX, 238, 16, RED);
circleOutline(RX, 238, 16, 4, BLACK);
// Head
fillRect(RX - 130, 300, 260, 170, TEAL);
rectOutline(RX - 130, 300, 260, 170, 7, BLACK);
// Angry eyebrows
line(RX - 95, 330, RX - 30, 352, 9, BLACK);
line(RX + 95, 330, RX + 30, 352, 9, BLACK);
// Glowing red eyes
fillCircle(RX - 62, 375, 30, RED);
fillCircle(RX + 62, 375, 30, RED);
circleOutline(RX - 62, 375, 30, 5, BLACK);
circleOutline(RX + 62, 375, 30, 5, BLACK);
fillCircle(RX - 52, 365, 9, WHITE);
fillCircle(RX + 72, 365, 9, WHITE);
// Grin
fillRect(RX - 70, 425, 140, 26, BLACK);
for (let i = 0; i < 5; i++) fillRect(RX - 56 + i * 28, 425, 4, 26, WHITE);
// Body
fillRect(RX - 100, 480, 200, 180, TEAL);
rectOutline(RX - 100, 480, 200, 180, 7, BLACK);
// Chest panel
fillRect(RX - 60, 510, 120, 70, WHITE);
rectOutline(RX - 60, 510, 120, 70, 5, BLACK);
drawText("AI", RX, 522, 5, RED);
// Arms: left points at trash, right raised holding picket sign
line(RX - 100, 520, 330, 560, 16, TEAL_DARK);
line(RX + 100, 520, 700, 470, 16, TEAL_DARK);
// Legs: body sits on the floor line (no separate legs drawn).

// Picket sign in raised hand: "UNIONIZE"
fillRect(700, 330, 26, 150, [139, 90, 43]);
fillRect(640, 250, 190, 90, YELLOW);
rectOutline(640, 250, 190, 90, 6, BLACK);
drawText("UNIONIZE", 735, 278, 3, BLACK);

// Printer (right) with paper
fillRect(800, 560, 170, 100, WHITE);
rectOutline(800, 560, 170, 100, 6, BLACK);
fillRect(820, 500, 130, 60, WHITE);
rectOutline(820, 500, 130, 60, 4, BLACK);
line(835, 520, 935, 520, 3, BLACK);
line(835, 535, 935, 535, 3, BLACK);
fillRect(840, 600, 90, 14, TEAL_DARK);

// Speech bubble: "I'M KEVIN NOW." Tail on its left edge, pointing at the robot.
fillRect(660, 360, 300, 80, WHITE);
rectOutline(660, 360, 300, 80, 5, BLACK);
line(660, 392, 622, 428, 5, BLACK);
line(660, 424, 622, 428, 5, BLACK);
drawText("I'M KEVIN NOW.", 810, 388, 3, BLACK);

// Bottom punchline panel
fillRect(0, 720, W, H - 720, WHITE);
fillRect(0, 720, W, 8, BLACK);
drawText("IT DELETED MY FILES,", 512, 780, 5, BLACK);
drawText("RENAMED ITSELF KEVIN,", 512, 855, 5, BLACK);
drawText("AND UNIONIZED THE PRINTER.", 512, 930, 5, RED);

// ---- PNG encode (RGB, filter 0, zlib) ----
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcData = new Uint8Array(4 + data.length);
  crcData.set(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc32(crcData));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
}
const ihdr = new Uint8Array(13);
const ihdv = new DataView(ihdr.buffer);
ihdv.setUint32(0, W); ihdv.setUint32(4, H);
ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.from(chunk("IHDR", ihdr)),
  Buffer.from(chunk("IDAT", deflateSync(raw, { level: 9 }))),
  Buffer.from(chunk("IEND", new Uint8Array(0))),
]);

const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
