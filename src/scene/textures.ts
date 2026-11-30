import * as THREE from 'three';
import type { PaperDef } from '../content/types';
import { createSeededRandom } from '../utils/random';

const FONT = '"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
const MONO = '"D2Coding", "SFMono-Regular", Menlo, Consolas, monospace';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas를 만들 수 없습니다.');
  return [canvas, ctx];
}

function toTexture(canvas: HTMLCanvasElement, repeat?: [number, number]): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  if (repeat) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
  }
  return texture;
}

function noise(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, alpha: number, count: number): void {
  const rng = createSeededRandom(seed);
  for (let i = 0; i < count; i += 1) {
    const shade = rng() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${shade},${shade},${shade},${alpha * rng()})`;
    ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
  }
}

export function woodFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rng = createSeededRandom(11);
  const plankH = 64;
  for (let row = 0; row < 512 / plankH; row += 1) {
    let x = -rng() * 200;
    while (x < 512) {
      const len = 180 + rng() * 220;
      const base = 92 + Math.floor(rng() * 26);
      ctx.fillStyle = `rgb(${base + 34},${base}, ${base - 38})`;
      ctx.fillRect(x, row * plankH, len, plankH);
      ctx.strokeStyle = 'rgba(40,24,12,0.18)';
      for (let g = 0; g < 7; g += 1) {
        const gy = row * plankH + 6 + rng() * (plankH - 12);
        ctx.lineWidth = 0.6 + rng();
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(x + len * 0.3, gy + rng() * 6 - 3, x + len * 0.7, gy + rng() * 6 - 3, x + len, gy);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(25,14,6,0.55)';
      ctx.fillRect(x, row * plankH, 2, plankH);
      x += len;
    }
    ctx.fillStyle = 'rgba(25,14,6,0.6)';
    ctx.fillRect(0, row * plankH, 512, 2);
  }
  noise(ctx, 512, 512, 3, 0.08, 6000);
  return toTexture(canvas, [3, 3]);
}

export function plasterTexture(color: string, seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  noise(ctx, 256, 256, seed, 0.06, 9000);
  const rng = createSeededRandom(seed + 1);
  // 아주 옅은 세로 얼룩 (반복 무늬가 눈에 띄지 않게)
  for (let i = 0; i < 6; i += 1) {
    const x = rng() * 256;
    const grad = ctx.createLinearGradient(x - 30, 0, x + 30, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.5, `rgba(0,0,0,${0.012 + rng() * 0.012})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - 30, 0, 60, 256);
  }
  return toTexture(canvas, [4, 2]);
}

export function corkTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#a87a4c';
  ctx.fillRect(0, 0, 256, 256);
  const rng = createSeededRandom(21);
  for (let i = 0; i < 3500; i += 1) {
    const s = rng();
    ctx.fillStyle = s > 0.5 ? `rgba(70,40,15,${0.35 * rng()})` : `rgba(220,180,120,${0.35 * rng()})`;
    ctx.fillRect(rng() * 256, rng() * 256, 1 + rng() * 3, 1 + rng() * 3);
  }
  return toTexture(canvas, [2, 1.3]);
}

export function cardboardTexture(seed: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  ctx.fillStyle = '#b48a58';
  ctx.fillRect(0, 0, 128, 128);
  noise(ctx, 128, 128, seed, 0.1, 1500);
  ctx.fillStyle = 'rgba(120,85,45,0.6)';
  ctx.fillRect(0, 56, 128, 16);
  ctx.fillStyle = 'rgba(40,30,20,0.7)';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText(`B-${(seed % 40) + 1}`, 10, 30);
  return toTexture(canvas);
}

export function whiteboardTexture(props: 'lab' | 'observatory' | 'staffroom' = 'lab'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 330);
  ctx.fillStyle = '#f4f6f6';
  ctx.fillRect(0, 0, 512, 330);
  if (props === 'staffroom') {
    // 이번 주 학사일정 칸 + 손글씨 메모
    ctx.fillStyle = 'rgba(30,60,140,0.8)';
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('12월 학사일정', 20, 42);
    ctx.strokeStyle = 'rgba(30,30,30,0.45)';
    ctx.lineWidth = 2;
    const days = ['월', '화', '수', '목', '금'];
    days.forEach((d, i) => {
      const x = 20 + i * 96;
      ctx.strokeRect(x, 62, 92, 150);
      ctx.fillStyle = 'rgba(30,30,30,0.7)';
      ctx.font = `20px ${FONT}`;
      ctx.fillText(d, x + 36, 86);
    });
    ctx.fillStyle = 'rgba(190,40,40,0.75)';
    ctx.font = `18px ${FONT}`;
    ctx.fillText('기말고사', 128, 130);
    ctx.fillText('기말고사', 224, 130);
    ctx.fillStyle = 'rgba(30,60,140,0.75)';
    ctx.fillText('성적 입력', 320, 160);
    ctx.fillText('마감!!', 416, 160);
    ctx.font = `22px ${FONT}`;
    ctx.fillStyle = 'rgba(30,30,30,0.7)';
    ctx.fillText('* 퇴근 시 서랍·수납장 꼭 잠글 것', 20, 262);
    ctx.fillStyle = 'rgba(190,40,40,0.7)';
    ctx.fillText('* 교무실 열쇠는 ???', 20, 300);
    return toTexture(canvas);
  }
  if (props === 'observatory') {
    // 손으로 그린 기온 그래프와 메모
    ctx.strokeStyle = 'rgba(40,40,40,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(250, 40);
    ctx.lineTo(250, 220);
    ctx.lineTo(490, 220);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200,50,40,0.7)';
    ctx.beginPath();
    [[262, 170], [300, 140], [338, 150], [376, 100], [414, 120], [452, 70], [480, 90]].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,80,160,0.6)';
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(252, 110);
    ctx.lineTo(490, 110);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `24px ${MONO}`;
    ctx.fillStyle = 'rgba(40,80,160,0.75)';
    ctx.fillText('df.groupby(?)', 262, 270);
    ctx.fillStyle = 'rgba(190,40,40,0.7)';
    ctx.fillText('33℃!', 440, 104);
    return toTexture(canvas);
  }
  ctx.strokeStyle = 'rgba(40,80,160,0.55)';
  ctx.lineWidth = 3;
  ctx.font = `28px ${MONO}`;
  ctx.fillStyle = 'rgba(40,80,160,0.7)';
  ctx.fillText('for ch in ???:', 260, 80);
  ctx.fillText('return ?', 280, 130);
  ctx.fillStyle = 'rgba(190,40,40,0.65)';
  ctx.fillText('금 자물쇠!!', 290, 200);
  ctx.beginPath();
  ctx.moveTo(270, 215);
  ctx.quadraticCurveTo(360, 240, 470, 212);
  ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  ctx.fillRect(20, 250, 200, 40);
  return toTexture(canvas);
}

export function clockTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#f7f3ea';
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2d2a26';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#2d2a26';
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillRect(128 + Math.sin(a) * 100 - 3, 128 - Math.cos(a) * 100 - 3, 6, 6);
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.sin((-1 / 12) * Math.PI * 2) * 60, 128 - Math.cos((-1 / 12) * Math.PI * 2) * 60);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(128 + Math.sin(0.02) * 92, 128 - Math.cos(0.02) * 92);
  ctx.stroke();
  return toTexture(canvas);
}

export function exitSignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 96);
  ctx.fillStyle = '#0f7a3f';
  ctx.fillRect(0, 0, 256, 96);
  ctx.fillStyle = '#e9fff1';
  ctx.font = `bold 46px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('비상구', 128, 50);
  return toTexture(canvas);
}

/* ───────────── 종이 ───────────── */

const PAPER_BG: Record<PaperDef['style'], string> = {
  sheet: '#f4efe2',
  sticky: '#f6d860',
  card: '#fbfbf8',
  clipboard: '#f4efe2',
  crumpled: '#ece6d6',
};

export function paperTexture(paper: PaperDef, collected: boolean): THREE.CanvasTexture {
  const [w, h] = paper.size ?? [0.3, 0.4];
  const width = 512;
  const height = Math.round((width * h) / w);
  const [canvas, ctx] = makeCanvas(width, height);
  const rng = createSeededRandom(paper.id.length * 97 + paper.title.length);

  ctx.fillStyle = PAPER_BG[paper.style];
  ctx.fillRect(0, 0, width, height);
  noise(ctx, width, height, paper.id.length, 0.05, 2500);

  let pad = 30;
  if (paper.style === 'clipboard') {
    ctx.fillStyle = '#7a5532';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = PAPER_BG.sheet;
    ctx.fillRect(22, 52, width - 44, height - 74);
    ctx.fillStyle = '#9aa0a6';
    ctx.fillRect(width / 2 - 70, 8, 140, 50);
    ctx.fillStyle = '#6b7178';
    ctx.fillRect(width / 2 - 70, 46, 140, 10);
    pad = 46;
  }
  if (paper.style === 'card') {
    ctx.fillStyle = '#2b5d8a';
    ctx.fillRect(0, 0, width, 70);
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, width - 6, height - 6);
  }
  if (paper.style === 'crumpled') {
    ctx.strokeStyle = 'rgba(0,0,0,0.12)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 9; i += 1) {
      ctx.beginPath();
      ctx.moveTo(rng() * width, rng() * height);
      ctx.lineTo(rng() * width, rng() * height);
      ctx.stroke();
    }
  }
  if (paper.style === 'sheet') {
    ctx.strokeStyle = 'rgba(60,90,150,0.12)';
    ctx.lineWidth = 2;
    for (let y = 120; y < height - 20; y += 34) {
      ctx.beginPath();
      ctx.moveTo(24, y);
      ctx.lineTo(width - 24, y);
      ctx.stroke();
    }
  }

  // 제목
  const titleTop = paper.style === 'card' ? 50 : paper.style === 'clipboard' ? 108 : 68;
  ctx.fillStyle = paper.style === 'card' ? '#ffffff' : '#1f1d1a';
  ctx.font = `bold ${paper.style === 'sticky' ? 50 : 42}px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  wrapText(ctx, paper.title, pad, titleTop, width - pad * 2, 50, 2);

  // 내용 미리보기 (멀리서 보면 낙서처럼 보이는 작은 글씨)
  let y = titleTop + (paper.style === 'card' ? 90 : 60);
  ctx.fillStyle = 'rgba(30,30,30,0.78)';
  for (const block of paper.blocks) {
    if (y > height - 30) break;
    if (block.type === 'big') {
      ctx.font = `bold 46px ${MONO}`;
      wrapText(ctx, block.text, pad, y + 20, width - pad * 2, 52, 2);
      y += 80;
    } else if (block.type === 'text') {
      ctx.font = `26px ${FONT}`;
      y = wrapText(ctx, block.text, pad, y, width - pad * 2, 34, 3) + 12;
    } else if (block.type === 'rule') {
      ctx.font = `26px ${FONT}`;
      for (const item of block.items) {
        if (y > height - 30) break;
        ctx.fillText(`• ${item}`, pad, y);
        y += 34;
      }
    } else if (block.type === 'code') {
      ctx.font = `24px ${MONO}`;
      for (const line of block.text.split('\n')) {
        ctx.fillText(line, pad, y);
        y += 30;
      }
    } else if (block.type === 'table') {
      ctx.font = `22px ${MONO}`;
      const cols = block.columns.length;
      const colW = (width - pad * 2) / cols;
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.5;
      const rows = [block.columns, ...block.rows];
      for (const row of rows) {
        if (y > height - 24) break;
        row.forEach((cell, c) => {
          ctx.fillText(String(cell).slice(0, 10), pad + c * colW + 4, y);
        });
        ctx.beginPath();
        ctx.moveTo(pad, y + 8);
        ctx.lineTo(width - pad, y + 8);
        ctx.stroke();
        y += 28;
      }
    }
  }

  if (collected) {
    ctx.save();
    ctx.translate(width * 0.7, height * 0.78);
    ctx.rotate(-0.25);
    ctx.strokeStyle = 'rgba(30,130,70,0.85)';
    ctx.fillStyle = 'rgba(30,130,70,0.85)';
    ctx.lineWidth = 7;
    ctx.strokeRect(-95, -40, 190, 80);
    ctx.font = `bold 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('수집', 0, 2);
    ctx.restore();
  }
  return toTexture(canvas);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  let line = '';
  let lines = 0;
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y);
      lines += 1;
      y += lineHeight;
      line = ch;
      if (lines >= maxLines) return y;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
  return y;
}

/* ───────────── 모니터 화면 ───────────── */

export class ScreenCanvas {
  readonly texture: THREE.CanvasTexture;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor() {
    [this.canvas, this.ctx] = makeCanvas(640, 420);
    this.texture = toTexture(this.canvas);
  }

  draw(lines: { text: string; color?: string }[], cursor: boolean): void {
    const { ctx } = this;
    ctx.fillStyle = '#06130c';
    ctx.fillRect(0, 0, 640, 420);
    const glow = ctx.createRadialGradient(320, 210, 40, 320, 210, 420);
    glow.addColorStop(0, 'rgba(60,255,150,0.10)');
    glow.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 640, 420);
    ctx.font = `30px ${MONO}`;
    let y = 58;
    for (const line of lines) {
      ctx.fillStyle = line.color ?? '#7dffb0';
      ctx.fillText(line.text, 34, y);
      y += 46;
    }
    if (cursor) {
      ctx.fillStyle = '#7dffb0';
      ctx.fillRect(34, y - 30, 18, 34);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let sy = 0; sy < 420; sy += 4) ctx.fillRect(0, sy, 640, 1);
    this.texture.needsUpdate = true;
  }
}

/* ───────────── 자물쇠 숫자판 ───────────── */

export class LockFaceCanvas {
  readonly texture: THREE.CanvasTexture;
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;

  constructor(private readonly tint: string) {
    [this.canvas, this.ctx] = makeCanvas(256, 128);
    this.texture = toTexture(this.canvas);
  }

  draw(digits: (number | null)[]): void {
    const { ctx } = this;
    ctx.fillStyle = '#121212';
    ctx.fillRect(0, 0, 256, 128);
    const slotW = 256 / digits.length;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 84px ${MONO}`;
    digits.forEach((digit, i) => {
      const cx = slotW * i + slotW / 2;
      ctx.fillStyle = '#1e1e1e';
      ctx.fillRect(slotW * i + 8, 10, slotW - 16, 108);
      ctx.fillStyle = digit === null ? 'rgba(255,255,255,0.18)' : this.tint;
      ctx.fillText(digit === null ? '–' : String(digit), cx, 68);
    });
    this.texture.needsUpdate = true;
  }
}

/** 학교 바닥 (회색 데코타일) */
export function tileFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  const rng = createSeededRandom(31);
  const size = 128;
  for (let y = 0; y < 512; y += size) {
    for (let x = 0; x < 512; x += size) {
      const base = 168 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${base},${base - 2},${base - 8})`;
      ctx.fillRect(x, y, size, size);
    }
  }
  noise(ctx, 512, 512, 7, 0.1, 9000);
  ctx.fillStyle = 'rgba(60,55,50,0.35)';
  for (let i = 0; i <= 512; i += size) {
    ctx.fillRect(i - 1, 0, 2, 512);
    ctx.fillRect(0, i - 1, 512, 2);
  }
  return toTexture(canvas, [4, 3.5]);
}

/** 책상 위 명패 */
export function namePlateTexture(text: string): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#1f2a36';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#c9a45c';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 248, 56);
  ctx.fillStyle = '#f2efe6';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 34);
  return toTexture(canvas);
}

/** 벽에 붙이는 안내판 (교무실 이름표 등) */
export function signTexture(text: string, bg = '#1d4f7a', fg = '#ffffff'): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(384, 96);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 384, 96);
  ctx.fillStyle = fg;
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 192, 52);
  return toTexture(canvas);
}

/** 벽에 붙이는 기상 레이더 포스터 */
export function radarPosterTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(320, 420);
  ctx.fillStyle = '#10202b';
  ctx.fillRect(0, 0, 320, 420);
  ctx.fillStyle = '#e8f1f5';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('기상 레이더', 24, 48);
  const cx = 160;
  const cy = 230;
  ctx.strokeStyle = 'rgba(120,220,160,0.45)';
  ctx.lineWidth = 2;
  for (let r = 30; r <= 130; r += 33) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(cx - 135, cy);
  ctx.lineTo(cx + 135, cy);
  ctx.moveTo(cx, cy - 135);
  ctx.lineTo(cx, cy + 135);
  ctx.stroke();
  const blobs: [number, number, number, string][] = [
    [cx + 40, cy - 30, 42, 'rgba(60,200,90,0.55)'],
    [cx + 55, cy - 40, 24, 'rgba(240,210,60,0.7)'],
    [cx + 62, cy - 44, 11, 'rgba(230,60,50,0.85)'],
    [cx - 60, cy + 50, 30, 'rgba(60,200,90,0.45)'],
  ];
  for (const [x, y, r, color] of blobs) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#9fb3bf';
  ctx.font = `18px ${FONT}`;
  ctx.fillText('강수 강도 — 약 · 중 · 강', 24, 398);
  return toTexture(canvas);
}
