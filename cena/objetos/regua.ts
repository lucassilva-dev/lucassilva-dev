/** Régua de tomadas, plugues e o interruptor de fio que acende ou apaga o quarto. */
import { Camera, Objeto, S, colar, n, poligono } from '../camera.ts';
import type { P2, P3 } from '../camera.ts';
import { mistura, sombra, tom } from '../luz.ts';
import type { Paleta } from '../luz.ts';

/** caixa com as três faces que a câmera vê; `afina` encolhe o topo */
function caixa(cam: Camera, p: Paleta, o: Objeto, [x, y, z]: P3, [w, d, h]: P3, cor: string, afina = 0): string {
  const v = (X: number, Y: number, Z: number): P2 => cam.ver(o.no(X, Y, Z));
  const [a, b, c, e, t] = [x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + h];
  const i = afina;
  const lado = o.direita[1] < 0;
  const [k, j] = lado ? [b, b - i] : [a, a + i];
  /** contorno da própria cor: sem ele o fundo vaza na quina entre duas faces */
  const face = (fill: string, q: P2[]) => `<path fill="${fill}" stroke="${fill}" stroke-width=".8" stroke-linejoin="round" d="${poligono(q)}"/>`;
  return (
    face(tom(p, cor, o.normal([lado ? 1 : -1, 0, i / h])), [v(k, c, z), v(k, e, z), v(j, e - i, t), v(j, c + i, t)]) +
    face(tom(p, cor, o.normal([0, -1, i / h])), [v(a, c, z), v(b, c, z), v(b - i, c + i, t), v(a + i, c + i, t)]) +
    face(tom(p, cor, [0, 0, 1]), [v(a + i, c + i, t), v(b - i, c + i, t), v(b - i, e - i, t), v(a + i, e - i, t)])
  );
}

const W = 632;
const F = 84;
const H = 24;
export const LUGAR = new Objeto(338, 128 / S, 2.5);
export const PONTA = (cam: Camera): P2 => cam.ver(LUGAR.no(W / 2, 4, 14));

/** posição X, no eixo da régua, que aparece em `x` px na imagem */
const eixo = (x: number): number => (x - LUGAR.origem[0]) / LUGAR.direita[0];

/** `juntas` são as posições em que a régua encaixa um módulo no outro: é onde passam os cortes das imagens */
export function regua(cam: Camera, p: Paleta, xs: number[], juntas: number[]): string {
  const o = LUGAR;
  const m = W / 2;
  const cantos: P3[] = [-m, m].flatMap((x) => [-F / 2, F / 2].flatMap((y): P3[] => [o.no(x, y, 0), o.no(x, y, H)]));
  const topo = tom(p, p.plastico, [0, 0, 1]);
  // tomada brasileira: rebaixo em hexágono deitado
  const tomadas = xs.map((x) => {
    const c = eixo(x) + m;
    return `<path d="M${n(c - 34)} 42L${n(c - 20)} 20H${n(c + 20)}L${n(c + 34)} 42L${n(c + 20)} 64H${n(c - 20)}Z" fill="${mistura(topo, '#000000', 0.22)}" stroke="#fff" stroke-opacity=".25"/>`;
  }).join('');
  const friso = (dx: number) => juntas.map((x) => {
    const X = eixo(x) + dx;
    const [a, b, c] = [cam.ver(o.no(X, -F / 2, 0)), cam.ver(o.no(X, -F / 2 + 2, H)), cam.ver(o.no(X, F / 2 - 2, H))];
    return `M${[a, b, c].map(([u, v]) => `${n(u)} ${n(v)}`).join('L')}`;
  }).join('');
  return (
    sombra(cam, p, cantos).chao +
    caixa(cam, p, o, [0, 0, 0], [W, F, H], p.plastico, 2) +
    `<path d="${friso(0)}" fill="none" stroke="#000" stroke-opacity=".42" stroke-width="2"/><path d="${friso(1.6)}" fill="none" stroke="#fff" stroke-opacity=".28"/>` +
    `<g transform="${colar(cam, o, [-m, F / 2, H], [1, 0, 0], [0, -1, 0])}">${tomadas}` +
    // chave geral acesa
    `<rect x="9" y="26" width="17" height="32" rx="3" fill="#1a0a0a"/><rect x="11" y="28" width="13" height="28" rx="2" fill="#ff5a3c"/><rect x="11" y="28" width="13" height="12" rx="2" fill="#fff" opacity=".3"/></g>`
  );
}

export function plugue(cam: Camera, p: Paleta, x: number): { corpo: string; saida: P2 } {
  const o = LUGAR;
  const X = eixo(x);
  const grafite = '#4a4e5c';
  const [lx, ly] = cam.ver(o.no(X, -17, H + 16));
  return {
    corpo:
      caixa(cam, p, o, [X, 0, H], [46, 34, 30], grafite, 5) +
      caixa(cam, p, o, [X, 6, H + 30], [18, 16, 10], grafite, 3) +
      `<circle cx="${n(lx)}" cy="${n(ly)}" r="6.5" fill="${p.azul}" opacity=".28"/><circle cx="${n(lx)}" cy="${n(ly)}" r="3" fill="${p.tema === 'noite' ? '#a9c0ff' : '#5f83ff'}"/>`,
    saida: cam.ver(o.no(X, 8, H + 40)),
  };
}

export const LUGAR_CHAVE = new Objeto(762, 126 / S, -4);
export function interruptor(cam: Camera, p: Paleta): { corpo: string; entrada: P2; saida: P2 } {
  const o = LUGAR_CHAVE;
  const cantos: P3[] = [-44, 44].flatMap((x) => [-19, 19].flatMap((y): P3[] => [o.no(x, y, 0), o.no(x, y, 20)]));
  const dia = p.tema === 'dia';
  const claro = mistura(tom(p, p.plastico, [0, 0, 1]), '#ffffff', 0.45);
  const escuro = mistura(tom(p, p.plastico, [0, 0, 1]), '#000000', 0.18);
  return {
    corpo:
      sombra(cam, p, cantos).chao +
      caixa(cam, p, o, [0, 0, 0], [88, 38, 20], p.plastico, 3) +
      `<g transform="${colar(cam, o, [-44, 19, 20], [1, 0, 0], [0, -1, 0])}"><rect x="22" y="8" width="44" height="22" rx="4" fill="#0006"/><rect x="24" y="10" width="20" height="18" rx="3" fill="${dia ? escuro : claro}"/><rect x="44" y="10" width="20" height="18" rx="3" fill="${dia ? claro : escuro}"/><circle cx="${dia ? 54 : 34}" cy="19" r="3.4" fill="none" stroke="${p.azul}" stroke-width="2"/></g>`,
    entrada: cam.ver(o.no(44, 0, 9)),
    saida: cam.ver(o.no(-44, 0, 9)),
  };
}
