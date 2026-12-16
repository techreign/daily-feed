import type { StoredResult } from './store.ts';

type Row = { name: string; streak: number; rate: number | null; cells: (StoredResult | null)[] };

/** Draws the tracker grid on a canvas and downloads it as a PNG. */
export function downloadTrackerImage(rows: Row[], days: string[]) {
  const cell = 28, gap = 6, left = 170, top = 70, right = 120, pad = 24;
  const w = left + days.length * (cell + gap) + right;
  const h = top + rows.length * (cell + gap) + pad + 20;
  const c = document.createElement('canvas');
  const dpr = 2;
  c.width = w * dpr;
  c.height = h * dpr;
  const g = c.getContext('2d')!;
  g.scale(dpr, dpr);
  g.fillStyle = '#0b0b0f';
  g.fillRect(0, 0, w, h);
  g.fillStyle = '#f4f4f6';
  g.font = '600 20px system-ui, sans-serif';
  g.fillText('My dailies', pad, 38);
  g.fillStyle = '#8b8b96';
  g.font = '13px system-ui, sans-serif';
  g.fillText(`${days[0]} – ${days[days.length - 1]}`, pad + 120, 38);
  rows.forEach((r, i) => {
    const y = top + i * (cell + gap);
    g.fillStyle = '#f4f4f6';
    g.font = '14px system-ui, sans-serif';
    g.fillText(r.name.slice(0, 20), pad, y + 19);
    r.cells.forEach((res, j) => {
      const x = left + j * (cell + gap);
      g.fillStyle = res ? (res.won ? '#3ccf74' : '#ef5a5a') : '#1d1d25';
      g.beginPath();
      g.roundRect(x, y, cell, cell, 6);
      g.fill();
    });
    g.fillStyle = '#8b8b96';
    g.fillText(`${r.streak ? '🔥' + r.streak + '  ' : ''}${r.rate == null ? '' : Math.round(r.rate * 100) + '%'}`, left + days.length * (cell + gap) + 10, y + 19);
  });
  g.fillStyle = '#55555f';
  g.font = '12px system-ui, sans-serif';
  g.fillText('Daily Feed', pad, h - 14);
  const a = document.createElement('a');
  a.download = 'my-dailies.png';
  a.href = c.toDataURL('image/png');
  a.click();
}
