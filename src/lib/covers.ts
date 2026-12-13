import type { Specimen } from '../content';

// Illustrations are normalized to the same sleeve size for the archive handoff.
export function drawCover(canvas: HTMLCanvasElement, item: Specimen, scale = 1) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = Math.round(840 * scale);
  canvas.height = Math.round(560 * scale);
  if (scale !== 1) ctx.scale(scale, scale);
  const [ground, ink] = item.color;
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, 840, 560);
  ctx.strokeStyle = ctx.fillStyle = ink;
  function stroke(points: number[][], alpha = 1, width = 1.6) {
    if (!ctx || !points.length) return;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(28, 22, 784, 400);
  ctx.clip();
  switch (item.slug) {
    case 'midi-composer':
      for (let x = 40; x < 820; x += 48)
        stroke(
          [
            [x, 38],
            [x, 410],
          ],
          0.2
        );
      for (let i = 0; i < 14; i++)
        stroke(
          [
            [40, 50 + i * 26],
            [800, 50 + i * 26],
          ],
          0.18
        );
      for (let voice = 0; voice < 3; voice++)
        for (let n = 0; n < 21; n++) {
          const y =
            76 +
            voice * 85 +
            Math.round(2 * Math.sin(n * 0.7 + voice) + Math.cos(n * 0.38)) * 14;
          ctx.globalAlpha = 0.96 - voice * 0.19;
          ctx.fillRect(41 + n * 37, y, 21 + (n % 4) * 6, 8);
        }
      break;
    case 'leadsheet-to-audio':
      for (let j = 0; j < 5; j++)
        stroke(
          [
            [36, 66 + j * 14],
            [804, 66 + j * 14],
          ],
          0.4
        );
      for (let j = 0; j < 17; j++) {
        const x = 48 + j * 46,
          y = 86 + Math.round(Math.sin(j * 0.82) * 3) * 7;
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.ellipse(x, y, 8, 5, -0.4, 0, 2 * Math.PI);
        ctx.fill();
        stroke([
          [x + 7, y],
          [x + 7, y - 36],
        ]);
      }
      for (let j = 0; j < 9; j++)
        stroke(
          Array.from({ length: 390 }, (_, i) => [
            34 + 2 * i,
            263 +
              j * 7 +
              (45 + 22 * Math.sin(i * 0.046)) *
                Math.sin(i * 0.19 + j * 0.21) *
                Math.sin(i * 0.024),
          ]),
          0.46
        );
      break;
    case 'th-intensity':
      for (let j = 0; j < 13; j++) {
        const s = 1 - j * 0.034;
        stroke(
          Array.from({ length: 201 }, (_, i) => {
            const a = (i * Math.PI) / 100,
              k = 1 + 0.06 * Math.cos(4 * a) + 0.04 * Math.sin(7 * a);
            return [
              420 + 302 * k * s * Math.cos(a),
              217 + 156 * k * s * Math.sin(a),
            ];
          }),
          0.45 + j * 0.025
        );
      }
      ctx.globalAlpha = 1;
      ctx.lineWidth = 4;
      for (const [x, y] of [
        [288, 170],
        [340, 256],
        [489, 168],
        [536, 252],
      ])
        ctx.strokeRect(x - 17, y - 13, 34, 26);
      break;
    case 'allen-cell-types':
      for (let j = 0; j < 11; j++)
        stroke(
          Array.from({ length: 380 }, (_, i) => {
            const p = (i - 114 - j * 8) / 6;
            return [
              38 + 2 * i,
              179 +
                j * 13 -
                115 * Math.exp(-p * p) +
                23 * Math.exp(-((p - 2) ** 2) / 4) +
                3 * Math.sin(i * 0.05 + j),
            ];
          }),
          0.38 + j * 0.05
        );
      break;
    case 'syllabus-tasks':
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.85;
      ctx.strokeRect(48, 36, 292, 364);
      ctx.globalAlpha = 0.22;
      ctx.fillRect(48, 36, 292, 34);
      for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = 0.62 - i * 0.06;
        ctx.fillRect(68, 92 + i * 36, 228 - i * 19, 7);
      }
      for (let i = 0; i < 4; i++) {
        const y = 58 + i * 82;
        ctx.globalAlpha = 1;
        ctx.font = '500 28px "Geist Mono Variable", ui-monospace, monospace';
        ctx.fillText(String(i + 1), 372, y + 28);
        ctx.strokeRect(418, y + 4, 22, 22);
        stroke([[422, y + 15], [427, y + 20], [437, y + 9]], 1, 2);
        ctx.globalAlpha = 0.9;
        ctx.fillRect(458, y + 12, 280 - i * 48, 9);
        ctx.globalAlpha = 0.35;
        ctx.fillRect(458, y + 32, 32, 5);
      }
      break;
    case 'signalor-diagnostics':
      for (let i = 0; i < 6; i++) {
        const y = 68 + i * 56;
        stroke(
          [
            [42, y],
            [210, y],
            [252, y - 17],
            [513, y - 17],
            [561, y],
            [794, y],
          ],
          0.66,
          2
        );
        ctx.globalAlpha = 1;
        ctx.fillRect(268 + i * 40, y - 23, 14, 12);
      }
      break;
    default:
      for (let i = 0; i < 7; i++) {
        const y = 48 + i * 51;
        ctx.globalAlpha = 0.55;
        ctx.strokeRect(72, y, 19, 19);
        ctx.fillRect(123, y + 7, 533 - i * 61, 5);
        stroke(
          [
            [666, y + 9],
            [786, y + 9],
          ],
          0.24
        );
      }
  }
  ctx.restore();
  stroke(
    [
      [35, 437],
      [805, 437],
    ],
    0.44
  );
  ctx.globalAlpha = 1;
  ctx.font = '400 47px "Newsreader Variable", Georgia, serif';
  ctx.fillText(item.short, 35, 511, 770);
}
