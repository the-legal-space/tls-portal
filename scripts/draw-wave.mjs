// Draws the black wave behind the login and sign up screens.
// Run it with: node scripts/draw-wave.mjs
import sharp from "sharp";

function wave(w, h, { cols, rows, horizon, dot }) {
  const marks = [];
  for (let r = 0; r < rows; r++) {
    const near = r / (rows - 1); // 0 at the back, 1 at the front
    const spread = 0.55 + 1.15 * near ** 1.25;
    for (let c = 0; c < cols; c++) {
      const across = c / (cols - 1) - 0.5;
      const x = w * (0.5 + across * spread * 1.35);
      const swell = Math.sin(across * 5.2 + near * 2.1 + 0.6) * 0.62 + Math.sin(across * 2.3 - near * 3.4) * 0.5;
      const y = h * (horizon + near ** 1.45 * (1.12 - horizon)) - h * 0.17 * swell * (1 - near * 0.45);
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
      // Light falls on the crest and fades to black at the back and the lower left.
      const crest = Math.max(0, swell + 0.35) ** 1.2;
      const fade = Math.min(1, near * 16 + 0.25) * (1 - near * 0.72) * Math.min(1, Math.max(0.12, x / w + 0.35));
      const light = Math.min(1, (0.24 + crest * 1.25) * fade);
      if (light < 0.03) continue;
      const s = dot * (0.5 + near * 1.5);
      marks.push(`<path d="M${(x - s).toFixed(1)} ${(y + s * 0.35).toFixed(1)}Q${x.toFixed(1)} ${(y - s * 0.95).toFixed(1)} ${(x + s).toFixed(1)} ${(y + s * 0.35).toFixed(1)}" stroke-width="${(s * 0.5).toFixed(1)}" opacity="${light.toFixed(2)}"/>`);
    }
  }
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#080808"/><g fill="none" stroke="#fff" stroke-linecap="round">${marks.join("")}</g></svg>`);
}

const big = await sharp(wave(2000, 1500, { cols: 150, rows: 95, horizon: 0.3, dot: 4.6 })).resize(1600).webp({ quality: 45 }).toFile("public/wave.webp");
const small = await sharp(wave(860, 520, { cols: 74, rows: 42, horizon: 0.18, dot: 3.4 })).webp({ quality: 50 }).toFile("public/wave-small.webp");
console.log(big.size, small.size);
