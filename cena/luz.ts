/** Cores tiradas da foto de perfil, a luz da janela e as sombras que ela projeta. */
import { C, S, n, poligono, ponto, unitario, visivel, profundidade, menos, vezes } from './camera.ts';
import type { Camera, Objeto, P2, P3 } from './camera.ts';

export type Tema = 'noite' | 'dia';
export const TEMAS: Tema[] = ['noite', 'dia'];

type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const hexa = (c: number[]): string => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mistura = (a: string, b: string, t: number): string => {
  const [x, y] = [rgb(a), rgb(b)];
  return hexa(x.map((v, i) => v + (y[i]! - v) * t));
};

type Luz = { ambiente: number; direta: number; sombra: string };
export type Paleta = {
  tema: Tema;
  parede: [string, string];
  rodape: [string, string];
  piso: [string, string];
  rejunte: [string, string];
  asfalto: string;
  lateral: string;
  borda: string;
  letra: string;
  letra2: string;
  noChao: string;
  plastico: string;
  luz: Luz;
  azul: string;
  azulClaro: string;
  janelaChao: [string, number];
  janelaParede: [string, number];
  sombra: number;
  poeira: string;
};

export const PALETAS: Record<Tema, Paleta> = {
  noite: {
    tema: 'noite',
    parede: ['#142b2d', '#24504e'],
    rodape: ['#55181b', '#7a2a27'],
    piso: ['#260b10', '#4d1619'],
    rejunte: ['#19060a', '#8a3a36'],
    asfalto: '#14151c',
    lateral: '#262833',
    borda: '#e8dec6',
    letra: '#f1e8d3',
    letra2: '#a9c7bf',
    noChao: '#fff3dc',
    plastico: '#cfc5ab',
    luz: { ambiente: 0.3, direta: 0.52, sombra: '#0c1626' },
    azul: '#4d78ff',
    azulClaro: '#c3d2ff',
    janelaChao: ['#9a5a68', 0.34],
    janelaParede: ['#a8d5cf', 0.13],
    sombra: 0.42,
    poeira: '#dfeee9',
  },
  dia: {
    tema: 'dia',
    parede: ['#bcd6cb', '#93b8ad'],
    rodape: ['#9c271f', '#c94f41'],
    piso: ['#8a1e18', '#ba352b'],
    rejunte: ['#74160f', '#e07a6d'],
    asfalto: '#23242c',
    lateral: '#3a3c48',
    borda: '#fff6e0',
    letra: '#12302e',
    letra2: '#23494a',
    noChao: '#fff3dc',
    plastico: '#e9dfc6',
    luz: { ambiente: 0.62, direta: 0.44, sombra: '#5a4a4e' },
    azul: '#2350e6',
    azulClaro: '#8fabff',
    janelaChao: ['#ff9c5e', 0.4],
    janelaParede: ['#fff6d6', 0.55],
    sombra: 0.3,
    poeira: '#fff3cf',
  },
};

/** de onde a luz vem, para o tom de cada face */
const DE_ONDE = unitario([-0.62, -0.35, 0.7]);
/** para onde ela vai, para as sombras e para o desenho da janela no chão */
export const RAIO = unitario([0.5, 0.74, -0.4]);

export function tom(p: Paleta, cor: string, normal: P3): string {
  const k = p.luz.ambiente + p.luz.direta * Math.max(0, ponto(unitario(normal), DE_ONDE));
  return k < 1 ? mistura(cor, p.luz.sombra, 1 - k) : mistura(cor, '#ffffff', Math.min(1, k - 1));
}

// ---------------------------------------------------------------- geometria plana das sombras

/** fecho convexo, sentido anti-horário */
export function fecho(pts: P2[]): P2[] {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lado = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const meia = (l: P2[]) => {
    const h: P2[] = [];
    for (const q of l) {
      while (h.length > 1 && lado(h.at(-2)!, h.at(-1)!, q) <= 0) h.pop();
      h.push(q);
    }
    return h.slice(0, -1);
  };
  return [...meia(p), ...meia(p.reverse())];
}

/** corta um polígono convexo pelo semiplano a·x + b·y ≤ c */
export function corta(p: P2[], a: number, b: number, c: number): P2[] {
  const f = (q: P2) => a * q[0] + b * q[1] - c;
  return p.flatMap((q, i) => {
    const r = p[(i + 1) % p.length]!;
    const [d, e] = [f(q), f(r)];
    const saida: P2[] = d <= 0 ? [q] : [];
    if (d < 0 !== e < 0 && d !== e) {
      const t = d / (d - e);
      saida.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]);
    }
    return saida;
  });
}

/** sombra de um sólido convexo: a parte que cai no chão e a que sobe a parede */
export function sombra(cam: Camera, p: Paleta, pontos: P3[], parede = Infinity, forca = 1): { chao: string; parede: string } {
  const queda = pontos.map(([x, y, z]): P2 => [x + (RAIO[0] * z) / -RAIO[2], y + (RAIO[1] * z) / -RAIO[2]]);
  let chao = fecho(queda);
  if (Number.isFinite(parede)) chao = corta(chao, 0, 1, parede);
  const noChao = chao.length > 2 ? `<path fill="#000" opacity="${n(p.sombra * forca, 2)}" d="${poligono(chao.map(([x, y]) => cam.ver([x, y, 0])))}"/>` : '';
  if (!Number.isFinite(parede)) return { chao: noChao, parede: '' };
  const naParede = corta(
    fecho(pontos.map(([x, y, z]): P2 => {
      const t = (parede - y) / RAIO[1];
      return [x + RAIO[0] * t, z + RAIO[2] * t];
    })),
    0, -1, 0,
  );
  const alto = naParede.length > 2 ? `<path fill="#000" opacity="${n(p.sombra * 0.62, 2)}" d="${poligono(naParede.map(([x, z]) => cam.ver([x, parede, z])))}"/>` : '';
  return { chao: noChao, parede: alto };
}

// ---------------------------------------------------------------- cascas 3D

export type Face = { fundo: number; cor: string; d: string };

/** retângulo de cantos redondos no plano X/Z */
export function anelRedondo(w: number, h: number, r: number, cz: number, passos = 5): P2[] {
  const cantos: [number, number, number][] = [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]];
  return cantos.flatMap(([sx, sz, a0]) =>
    Array.from({ length: passos + 1 }, (_, i): P2 => {
      const a = ((a0 + (90 * i) / passos) * Math.PI) / 180;
      return [sx * (w / 2 - r) + r * Math.cos(a), cz + sz * (h / 2 - r) + r * Math.sin(a)];
    }),
  );
}

export const elipse = (rx: number, ry: number, cy: number, passos = 28): P2[] =>
  Array.from({ length: passos }, (_, i): P2 => {
    const a = (2 * Math.PI * i) / passos;
    return [rx * Math.cos(a), cy + ry * Math.sin(a)];
  });

/** liga anéis vizinhos em faces e pinta cada uma pela luz. `eixo` diz em que direção eles se empilham. */
export function casca(cam: Camera, obj: Objeto, p: Paleta, cor: string, aneis: [number, P2[]][], eixo: 'y' | 'z'): Face[] {
  const lugar = (nivel: number, [a, b]: P2): P3 => (eixo === 'y' ? obj.no(a, nivel, b) : obj.no(a, b, nivel));
  const faces: Face[] = [];
  aneis.slice(1).forEach(([z1, B], k) => {
    const [z0, A] = aneis[k]!;
    const meio = A.reduce((m, q): P2 => [m[0] + q[0] / A.length, m[1] + q[1] / A.length], [0, 0] as P2);
    A.forEach((a, i) => {
      const j = (i + 1) % A.length;
      const q = [lugar(z0, a), lugar(z0, A[j]!), lugar(z1, B[j]!), lugar(z1, B[i]!)] as const;
      let nr = vezes(menos(q[1], q[0]), menos(q[3], q[0]));
      if (ponto(nr, nr) < 1e-9) nr = vezes(menos(q[2], q[1]), menos(q[3], q[1]));
      const fora: P2 = [(a[0] + A[j]![0]) / 2 - meio[0], (a[1] + A[j]![1]) / 2 - meio[1]];
      const paraFora = eixo === 'y' ? obj.normal([fora[0], 0, fora[1]]) : obj.normal([fora[0], fora[1], 0]);
      if (ponto(nr, paraFora) < 0) nr = [-nr[0], -nr[1], -nr[2]];
      if (!visivel(nr)) return;
      const c = q.reduce((m, v): P3 => [m[0] + v[0] / 4, m[1] + v[1] / 4, m[2] + v[2] / 4], [0, 0, 0] as P3);
      faces.push({ fundo: profundidade(c), cor: tom(p, cor, nr), d: poligono(q.map((v) => cam.ver(v))) });
    });
  });
  return faces;
}

/** pinta de trás para a frente, juntando vizinhas da mesma cor; o contorno fino esconde a costura */
export function pinta(faces: Face[], ordenar = true): string {
  const f = ordenar ? [...faces].sort((a, b) => a.fundo - b.fundo) : faces;
  const grupos: { cor: string; d: string }[] = [];
  for (const { cor, d } of f) {
    const g = grupos.at(-1);
    if (g?.cor === cor) g.d += d;
    else grupos.push({ cor, d });
  }
  return `<g stroke-width=".6" stroke-linejoin="round">${grupos.map((g) => `<path fill="${g.cor}" stroke="${g.cor}" d="${g.d}"/>`).join('')}</g>`;
}

export { S, C };
