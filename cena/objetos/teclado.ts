/** O teclado da foto. Ninguém encosta nele: as setas seguem o piloto. */
import { Camera, Objeto, n, poligono, unitario } from '../camera.ts';
import type { P2, P3 } from '../camera.ts';
import { mistura, sombra, tom } from '../luz.ts';
import type { Paleta } from '../luz.ts';

const L = 286;
const F = 100;
const FRENTE = 11;
const FUNDO = 24;
const U = 13.6; // lado de uma tecla
export const LUGAR = new Objeto(318, 520, 13);

const rampa = (y: number): number => FRENTE + ((FUNDO - FRENTE) * y) / F;

/** ponta do cabo, atrás do teclado */
export const saidaDoCabo = (cam: Camera): P2 => cam.ver(LUGAR.no(83, 96, 10));

export function teclado(cam: Camera, p: Paleta, parede: number): string {
  const o = LUGAR;
  const m = L / 2;
  const v = (X: number, Y: number, Z: number) => cam.ver(o.no(X, Y, Z));
  const pinte = (cor: string, normal: P3) => tom(p, cor, o.normal(normal));
  const inclinado = unitario([0, -(FUNDO - FRENTE) / F, 1]);
  const topo = pinte(p.plastico, inclinado);
  const fundo = mistura(topo, '#000000', 0.55);
  const cantos: P3[] = [-m, m].flatMap((x): P3[] => [o.no(x, 0, 0), o.no(x, 0, FRENTE), o.no(x, F, 0), o.no(x, F, FUNDO)]);

  const base =
    sombra(cam, p, cantos, parede).chao +
    `<path fill="${pinte(p.plastico, [1, 0, 0])}" d="${poligono([v(m, 0, 0), v(m, F, 0), v(m, F, FUNDO), v(m, 0, FRENTE)])}"/>` +
    `<path fill="${pinte(p.plastico, [0, -1, 0])}" d="${poligono([v(-m, 0, 0), v(m, 0, 0), v(m, 0, FRENTE), v(-m, 0, FRENTE)])}"/>` +
    `<path fill="${topo}" d="${poligono([v(-m, 0, FRENTE), v(m, 0, FRENTE), v(m, F, FUNDO), v(-m, F, FUNDO)])}"/>` +
    `<path d="${poligono([v(-m, 0, FRENTE), v(m, 0, FRENTE)]).slice(0, -1)}" stroke="#fff" stroke-opacity=".35"/>`;

  const x0 = -m + 9;
  const xs = x0 + 15 * U + 7;
  const y0 = 7;
  const cava = (x: number, y: number, w: number, h: number) =>
    poligono([[x - 2, y - 1.5], [x + w * U + 1, y - 1.5], [x + w * U + 1, y + h * U + 1], [x - 2, y + h * U + 1]].map(([a, b]) => v(a!, b!, rampa(b!) + 0.2)));

  /** lado, frente e topo de uma tecla */
  const tecla = (x: number, y: number, w: number, alto = 6.5): [string, string, string] => {
    const [a, b, c, d] = [x + 0.7, x + w * U - 1.1, y + 0.7, y + U - 1.3];
    const i = 1.5;
    const pe = (k: number) => rampa(k) + 0.3;
    const cima = (k: number) => rampa(k) + alto;
    return [
      poligono([v(b, c, pe(c)), v(b, d, pe(d)), v(b - i, d - i * 0.6, cima(d)), v(b - i, c + i, cima(c + i))]),
      poligono([v(a, c, pe(c)), v(b, c, pe(c)), v(b - i, c + i, cima(c + i)), v(a + i, c + i, cima(c + i))]),
      poligono([v(a + i, c + i, cima(c + i)), v(b - i, c + i, cima(c + i)), v(b - i, d - i * 0.6, cima(d)), v(a + i, d - i * 0.6, cima(d))]),
    ];
  };

  const clara: string[] = ['', '', ''];
  const cinza: string[] = ['', '', ''];
  const poe = (onde: string[], t: string[]) => t.forEach((d, i) => (onde[i] += d));
  const fileiras = [[...Array(13).fill(1), 2], [1.5, ...Array(12).fill(1), 1.5], [1.75, ...Array(11).fill(1), 2.25], [2.25, ...Array(10).fill(1), 2.75], [1.5, 1.25, 1.25, 6.5, 1.25, 1.25, 2]];
  fileiras.forEach((f, i) => {
    let x = x0;
    for (const w of f) {
      poe(w === 6.5 || (w === 1 && i < 4) ? clara : cinza, tecla(x, y0 + (4 - i) * U, w));
      x += w * U;
    }
  });
  for (const l of [4, 3]) for (const c of [0, 1, 2]) poe(cinza, tecla(xs + c * U, y0 + l * U, 1));

  const setas = { esq: [0, 0], freio: [1, 0], dir: [2, 0], frente: [1, 1] } as const;
  for (const [c, l] of Object.values(setas)) poe(clara, tecla(xs + c * U, y0 + l * U, 1));

  const corClara = mistura(p.plastico, '#ffffff', 0.25);
  const corCinza = mistura(p.plastico, '#6d6a63', 0.45);
  const normais: P3[] = [[1, 0, 0.25], [0, -1, 0.25], inclinado];
  const teclas = normais.map((nr, i) => `<path fill="${pinte(corClara, nr)}" d="${clara[i]}"/><path fill="${pinte(corCinza, nr)}" d="${cinza[i]}"/>`).join('');

  const luzes = [0, 1, 2].map((i) => {
    const [x, y] = v(xs + 4 + i * 13, F - 8, rampa(F - 8) + 0.3);
    return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="1.7" ry="1.3" fill="${i ? '#000' : '#7dffb0'}" opacity="${i ? 0.35 : 1}"/>`;
  }).join('');

  const apertadas = Object.entries(setas).map(([nome, [c, l]]) => {
    const alta = tecla(xs + c * U, y0 + l * U, 1).join('');
    const [lado, frente, cima] = tecla(xs + c * U, y0 + l * U, 1, 3.2);
    return `<g class="${nome}"><path fill="${fundo}" stroke="${fundo}" d="${alta}"/><path fill="${mistura(p.azul, '#000000', 0.35)}" d="${lado}${frente}"/><path fill="${p.tema === 'noite' ? '#7d9dff' : p.azul}" d="${cima}"/></g>`;
  }).join('');

  return base + `<path fill="${fundo}" d="${cava(x0, y0, 15, 5)}${cava(xs, y0, 3, 2)}${cava(xs, y0 + 3 * U, 3, 2)}"/>` + teclas + luzes + apertadas;
}
