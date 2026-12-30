// Arma las imágenes del hero desde entrada/cliente. Los originales no están en el repo.
//   node diseno/herramientas/hero.mjs
// Necesita los tres archivos con el mismo encuadre: hero-img, hero-bg y hero-baul.
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join } from 'node:path';
const sharp = createRequire(join(homedir(), '.cache/estudio/x.js'))('sharp');
const E = 'entrada/cliente/', S = 'sitio/img/';
const { width: W, height: H } = await sharp(E + 'hero-img.jpeg').metadata();
const crudo = (f, c) => sharp(f).resize(W, H).toColourspace('srgb')[c === 4 ? 'ensureAlpha' : 'removeAlpha']().raw().toBuffer();
const [img, bg, baul] = await Promise.all([crudo(E + 'hero-img.jpeg', 3), crudo(E + 'hero-bg.jpeg', 3), crudo(E + 'hero-baul.png', 4)]);
// Fondo: la foto final alrededor del baúl (conserva su sombra) y el fondo limpio debajo.
const alfa = Buffer.alloc(W * H);
for (let i = 0; i < W * H; i++) alfa[i] = baul[i * 4 + 3] > 8 ? 255 : 0;
const r = W / 1344;
const gorda = await sharp(alfa, { raw: { width: W, height: H, channels: 1 } }).blur(3 * r).linear(4, 0).blur(2 * r).toColourspace('b-w').raw().toBuffer();
// El relleno toma la luz que tiene el piso alrededor del baúl, así no queda halo al moverse.
const alrededor = async (src) => {
  const b = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 3; c++) b[i * 3 + c] = gorda[i] ? 0 : src[i * 3 + c];
  return sharp(b, { raw: { width: W, height: H, channels: 3 } }).blur(14 * r).raw().toBuffer();
};
const [ai, ab] = await Promise.all([alrededor(img), alrededor(bg)]);
const fondo = Buffer.alloc(W * H * 3);
for (let i = 0; i < W * H; i++) {
  const k = gorda[i] / 255, n = i * 3;
  const li = ai[n] + ai[n + 1] + ai[n + 2], lb = ab[n] + ab[n + 1] + ab[n + 2];
  const luz = lb > 6 ? Math.min(1.1, li / lb) : 0.6;
  for (let c = 0; c < 3; c++) fondo[n + c] = Math.min(255, bg[n + c] * luz * k + img[n + c] * (1 - k));
}
const raw3 = { raw: { width: W, height: H, channels: 3 } };
const tope = Math.min(W, 3840);
await sharp(fondo, raw3).resize(tope).webp({ quality: 84 }).toFile(S + 'hero-fondo.webp');
await sharp(E + 'hero-baul.png').resize(tope).webp({ quality: 86, alphaQuality: 95 }).toFile(S + 'hero-baul.webp');
// Versión liviana y primera pintura
for (const w of [...new Set([720, 1344, 1920, 2560, 3840].filter((a) => a <= W))]) {
  for (const [n, g] of [['gris', true], ['color', false]]) {
    const s = sharp(E + 'hero-img.jpeg').resize(w); if (g) s.grayscale();
    await s.clone().avif({ quality: 56 }).toFile(`${S}hero-${n}-${w}.avif`);
    await s.clone().webp({ quality: 78 }).toFile(`${S}hero-${n}-${w}.webp`);
  }
}
console.log(`Hero desde ${W}x${H}`, W < 3840 ? 'AVISO: provisorio, no alcanza para 4K' : '');
