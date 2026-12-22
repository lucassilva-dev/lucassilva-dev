/**
 * O nome "Lucas" como circuito fechado, sem nenhum cruzamento, e o piloto que corre nele.
 *
 * A velocidade não é desenhada à mão. Cada curva tem um limite, v = √(aderência · raio), e duas
 * passagens pela pista acertam até onde dá para acelerar e quando é preciso frear.
 */
import { n } from './camera.ts';
import type { P2 } from './camera.ts';

type Canto = [x: number, y: number, raio: number];
type Reta = { tipo: 'reta'; de: P2; ate: P2 };
type Arco = { tipo: 'arco'; centro: P2; raio: number; a0: number; a1: number };
export type Trecho = Reta | Arco;

const FAIXA = 31; // distância entre duas faixas vizinhas
const LINHA = 104; // linha de base das letras
const VOLTA_RETA = 50; // a reta que sublinha o nome

function cantos(): Canto[] {
  const d = FAIXA;
  const g = d / 2; // grampo: a curva mais fechada possível entre faixas vizinhas
  const topo = LINHA + 226;
  const meio = LINHA + 113;
  const L = 40;
  const u1 = L + d + 72;
  const u2 = u1 + d + 64;
  const c1 = u2 + d + 40;
  const c2 = c1 + d + 82;
  const a1 = c2 + 34;
  const a2 = a1 + d + 82;
  const s1 = a2 + d + 40;
  const s2 = s1 + 112;
  const fim = s2 + 44;
  const rs = 55.3;
  return [
    [L, VOLTA_RETA, 34], [L, LINHA + 486, g], [L + d, LINHA + 486, g], [L + d, LINHA, 22], // L
    [u1, LINHA, 22], [u1, topo, g], [u1 + d, topo, g], [u1 + d, LINHA, 32], [u2, LINHA, 32], [u2, topo, g], [u2 + d, topo, g], [u2 + d, LINHA, 22], // u
    [c1, LINHA, 22], [c1, topo, 58], [c2, topo, g], [c2, topo - d, g], [c1 + d, topo - d, 27], [c1 + d, LINHA, 36], // c
    [a1, LINHA, 22], [a1, topo, 58], [a2 - d - 2, topo, g], [a2 - d - 2, topo - d, g], [a1 + d, topo - d, 27], [a1 + d, LINHA, 36], // a
    [a2, LINHA, 32], [a2, topo, g], [a2 + d, topo, g], [a2 + d, LINHA, 22],
    [s2, LINHA, rs], [s2, meio, rs], [s1, meio, rs], [s1, topo, rs], // s
    [fim, topo, 50], [fim, VOLTA_RETA, 36],
  ];
}

/** arredonda cada canto e devolve retas e arcos encadeados */
function trechos(c: Canto[]): Trecho[] {
  const curvas = c.map(([x, y, r], i) => {
    const a = c.at(i - 1)!;
    const b = c[(i + 1) % c.length]!;
    const uni = (p: Canto): P2 => {
      const l = Math.hypot(p[0] - x, p[1] - y);
      return [(p[0] - x) / l, (p[1] - y) / l];
    };
    const [v, w] = [uni(a), uni(b)];
    const abre = Math.acos(Math.max(-1, Math.min(1, v[0] * w[0] + v[1] * w[1])));
    const t = r / Math.tan(abre / 2);
    const bis: P2 = [v[0] + w[0], v[1] + w[1]];
    const k = r / Math.sin(abre / 2) / Math.hypot(...bis);
    return {
      de: [x + v[0] * t, y + v[1] * t] as P2,
      ate: [x + w[0] * t, y + w[1] * t] as P2,
      centro: [x + bis[0] * k, y + bis[1] * k] as P2,
      raio: r,
      esquerda: -v[0] * w[1] + v[1] * w[0] > 0,
    };
  });
  return curvas.flatMap(({ de, ate, centro, raio, esquerda }, i): Trecho[] => {
    const a0 = Math.atan2(de[1] - centro[1], de[0] - centro[0]);
    let a1 = Math.atan2(ate[1] - centro[1], ate[0] - centro[0]);
    if (esquerda && a1 < a0) a1 += 2 * Math.PI;
    if (!esquerda && a1 > a0) a1 -= 2 * Math.PI;
    const prox = curvas[(i + 1) % curvas.length]!.de;
    const arco: Trecho = { tipo: 'arco', centro, raio, a0, a1 };
    return Math.hypot(prox[0] - ate[0], prox[1] - ate[1]) > 0.05 ? [arco, { tipo: 'reta', de: ate, ate: prox }] : [arco];
  });
}

const comprimento = (t: Trecho): number => (t.tipo === 'reta' ? Math.hypot(t.ate[0] - t.de[0], t.ate[1] - t.de[1]) : Math.abs(t.a1 - t.a0) * t.raio);
const em = (t: Trecho, k: number): P2 => {
  if (t.tipo === 'reta') return [t.de[0] + (t.ate[0] - t.de[0]) * k, t.de[1] + (t.ate[1] - t.de[1]) * k];
  const a = t.a0 + (t.a1 - t.a0) * k;
  return [t.centro[0] + t.raio * Math.cos(a), t.centro[1] + t.raio * Math.sin(a)];
};
export const arcoSvg = (t: Arco, raio = t.raio): string => {
  const p = (a: number) => `${n(t.centro[0] + raio * Math.cos(a))} ${n(t.centro[1] + raio * Math.sin(a))}`;
  return `M${p(t.a0)}A${n(raio)} ${n(raio)} 0 ${+(Math.abs(t.a1 - t.a0) > Math.PI)} ${+(t.a1 > t.a0)} ${p(t.a1)}`;
};

/** começa a volta na linha de largada, no meio da reta que sublinha o nome */
function comecaNaLargada(ts: Trecho[]): { pista: Trecho[]; largada: P2 } {
  const i = ts.reduce((m, t, k) => (t.tipo === 'reta' && comprimento(t) > comprimento(ts[m]!) ? k : m), ts.findIndex((t) => t.tipo === 'reta'));
  const reta = ts[i] as Reta;
  const largada = em(reta, 0.3);
  return { largada, pista: [{ ...reta, de: largada }, ...ts.slice(i + 1), ...ts.slice(0, i), { ...reta, ate: largada }] };
}

export const { pista: PISTA, largada: LARGADA } = comecaNaLargada(trechos(cantos()));

export const DESENHO: string =
  `M${PISTA[0]!.tipo === 'reta' ? (PISTA[0] as Reta).de.map((v) => n(v)).join(' ') : ''}` +
  PISTA.map((t) => (t.tipo === 'reta' ? `L${t.ate.map((v) => n(v)).join(' ')}` : arcoSvg(t).replace(/^M[^A]+/, ''))).join('') +
  'Z';

// ---------------------------------------------------------------- física da volta

const ADERENCIA = 1500;
const ACELERA = 900;
const FREIA = 2000;
export const VMAX = 860;

type Amostra = { distancia: number; velocidade: number; curva: number; prevista: number };

function corre() {
  const curva: number[] = [];
  const xy: P2[] = [];
  for (const t of PISTA) {
    const partes = Math.max(1, Math.round(comprimento(t) / 2));
    for (let i = 0; i < partes; i++) {
      xy.push(em(t, i / partes));
      curva.push(t.tipo === 'reta' ? 0 : Math.sign(t.a1 - t.a0) / t.raio);
    }
  }
  const N = xy.length;
  const passo = xy.map((p, i) => Math.hypot(xy[(i + 1) % N]![0] - p[0], xy[(i + 1) % N]![1] - p[1]));
  const v = curva.map((k) => (k ? Math.min(VMAX, Math.sqrt(ADERENCIA / Math.abs(k))) : VMAX));
  for (let volta = 0; volta < 3; volta++) {
    for (let i = 0; i < N; i++) v[(i + 1) % N] = Math.min(v[(i + 1) % N]!, Math.sqrt(v[i]! ** 2 + 2 * ACELERA * passo[i]!));
    for (let i = N - 1; i >= 0; i--) v[i] = Math.min(v[i]!, Math.sqrt(v[(i + 1) % N]! ** 2 + 2 * FREIA * passo[i]!));
  }
  const tempo = [0];
  const dist = [0];
  for (let i = 0; i < N; i++) {
    tempo.push(tempo[i]! + (2 * passo[i]!) / (v[i]! + v[(i + 1) % N]!));
    dist.push(dist[i]! + passo[i]!);
  }
  return { N, curva, v, tempo, dist };
}
const r = corre();
export const VOLTA = r.tempo.at(-1)!; // segundos
const TOTAL = r.dist.at(-1)!;

/** onde o carro está no instante t */
export function instante(t: number): Amostra {
  let [a, b] = [0, r.N];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (r.tempo[m]! <= t) a = m;
    else b = m;
  }
  const k = (t - r.tempo[a]!) / Math.max(1e-9, r.tempo[a + 1]! - r.tempo[a]!);
  return {
    distancia: (r.dist[a]! + (r.dist[a + 1]! - r.dist[a]!) * k) / TOTAL,
    velocidade: r.v[a % r.N]!,
    curva: r.curva[a % r.N]!,
    prevista: r.v[(a + 6) % r.N]!,
  };
}

const QUADROS = 120;
export const AMOSTRAS: Amostra[] = Array.from({ length: QUADROS + 1 }, (_, i) => instante((VOLTA * i) / QUADROS));
const pct = (i: number) => n((100 * i) / QUADROS, 2);

/** um degrau para cada tecla: apertada enquanto o piloto precisa dela */
function tecla(nome: string, precisa: (a: Amostra) => boolean): string {
  const M = 800;
  const on = Array.from({ length: M }, (_, i) => precisa(instante((VOLTA * i) / M)));
  const folga = Math.round((M * 0.1) / VOLTA); // solta só se for por mais de 0,1 s
  for (let i = 1; i < M; i++) {
    if (on[i] || !on[i - 1]) continue;
    let f = i;
    while (f < M && !on[f]) f++;
    if (f < M && f - i <= folga) on.fill(true, i, f);
  }
  const o = (v?: boolean) => `{opacity:${v ? 1 : 0}}`;
  let k = `0%${o(on[0])}`;
  for (let i = 1; i < M; i++) if (on[i] !== on[i - 1]) k += `${n((100 * i) / M, 2)}%${o(on[i - 1])}${n((100 * i) / M + 0.02, 2)}%${o(on[i])}`;
  return `@keyframes ${nome}{${k}100%${o(on.at(-1))}}`;
}

export const CSS_VOLTA: string = [
  `@keyframes volta{${AMOSTRAS.map((a, i) => `${pct(i)}%{offset-distance:${n(100 * a.distancia, 2)}%}`).join('')}}`,
  `@keyframes rastro{${AMOSTRAS.map((a, i) => `${pct(i)}%{stroke-dashoffset:${n(-10000 * a.distancia, 0)}}`).join('')}}`,
  tecla('esq', (a) => a.curva > 0),
  tecla('dir', (a) => a.curva < 0),
  tecla('frente', (a) => a.prevista >= a.velocidade - 4 && (a.prevista > a.velocidade + 4 || a.velocidade > 800)),
  tecla('freio', (a) => a.prevista < a.velocidade - 4),
  `.carro{offset-path:path("${DESENHO}");offset-distance:26%;animation:volta ${n(VOLTA, 2)}s linear infinite}`,
  `.rastro{stroke-dashoffset:-2600;animation:rastro ${n(VOLTA, 2)}s linear infinite}`,
  ...['esq', 'dir', 'frente', 'freio'].map((t) => `.${t}{animation:${t} ${n(VOLTA, 2)}s infinite}`),
].join('');
