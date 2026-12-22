/** Piso de vermelhão, parede, rodapé, luz da janela e o fio que atravessa o README. */
import { Camera, S, n, poligono } from './camera.ts';
import type { P2, P3 } from './camera.ts';
import { RAIO, corta } from './luz.ts';
import type { Paleta } from './luz.ts';

/**
 * Medidas de cada tela. A altura de toda fatia é múltipla de `fileira`, então o corte entre
 * duas imagens cai sempre em cima do rejunte e a emenda some.
 */
export const TELAS = {
  computador: { largura: 846, colunas: 10, fileira: 54 },
  celular: { largura: 390, colunas: 6, fileira: 42 },
} as const;
export type Tela = keyof typeof TELAS;

/** sorteio com semente, para o piso sair igual toda vez */
export function sorteio(semente: number): () => number {
  let a = semente * 7919 + 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Recorte = { x?: number; largura: number; altura: number; topo?: number; semente: number };

/** placas do piso. `x` desloca o recorte quando a fatia é só um pedaço da largura. */
export function piso(p: Paleta, tela: Tela, { x = 0, largura: L, altura: H, topo = 0, semente }: Recorte): string {
  const { largura, colunas, fileira } = TELAS[tela];
  const q = largura / colunas;
  const rnd = sorteio(semente);
  const tons: Record<number, string> = {};
  const linhas = Math.ceil((H - topo) / fileira);
  for (let l = 0; l < linhas; l++) {
    for (let c = 0; c < colunas; c++) {
      const v = Math.floor(rnd() * 5);
      if (v > 1 && c * q < x + L && (c + 1) * q > x) tons[v] = (tons[v] ?? '') + `M${n(c * q - x)} ${n(H - (l + 1) * fileira)}h${n(q)}v${fileira}h${n(-q)}z`;
    }
  }
  const rejunte =
    // na emenda lateral cada fatia desenha a sua metade do rejunte; só as bordas do README ficam sem
    Array.from({ length: colunas - 1 }, (_, c) => (c + 1) * q - x).filter((v) => v > -0.5 && v < L + 0.5).map((v) => `M${n(v)} ${topo}V${H}`).join('') +
    Array.from({ length: linhas + 1 }, (_, l) => H - l * fileira).filter((y) => y > topo + 1 || !topo).map((y) => `M0 ${n(y)}H${n(L)}`).join('');
  const manchas: Record<number, [string, number]> = { 2: ['#000', 0.07], 3: ['#fff', 0.03], 4: ['#000', 0.12] };
  return (
    Object.entries(tons).map(([v, d]) => `<path fill="${manchas[+v]![0]}" opacity="${manchas[+v]![1]}" d="${d}"/>`).join('') +
    `<path d="${rejunte}" stroke="${p.rejunte[0]}" stroke-width="1.6" fill="none" opacity=".8"/>` +
    `<path transform="translate(1 1.2)" d="${rejunte}" stroke="${p.rejunte[1]}" stroke-width=".7" fill="none" opacity=".38"/>`
  );
}

/** fatia só de piso, com a cor contínua das vizinhas */
export function fundoPiso(p: Paleta, tela: Tela, r: Recorte): string {
  return `<rect width="${n(r.largura)}" height="${r.altura}" fill="${p.piso[1]}"/>${piso(p, tela, r)}`;
}

/** janela de quatro folhas: a luz cai no piso e, se chegar lá, sobe a parede */
export function janela(cam: Camera, p: Paleta, parede: number, celular: boolean): string {
  const [x0, dx, w, z0, dz, h] = celular ? [-150, 82, 75, 170, 104, 96] : [-210, 118, 108, 232, 138, 128];
  let chao = '';
  let alto = '';
  for (const i of [0, 1]) {
    for (const j of [0, 1]) {
      const x = x0 + i * dx;
      const z = z0 + j * dz;
      const folha: P3[] = [[x, -150, z], [x + w, -150, z], [x + w, -150, z + h], [x, -150, z + h]];
      const c = corta(folha.map((q): P2 => [q[0] + (RAIO[0] * q[2]) / -RAIO[2], q[1] + (RAIO[1] * q[2]) / -RAIO[2]]), 0, 1, parede);
      const t = (parede + 150) / RAIO[1];
      const a = corta(folha.map((q): P2 => [q[0] + RAIO[0] * t, q[2] + RAIO[2] * t]), 0, -1, 0);
      if (c.length > 2) chao += poligono(c.map(([u, v]) => cam.ver([u, v, 0])));
      if (a.length > 2) alto += poligono(a.map(([u, v]) => cam.ver([u, parede, v])));
    }
  }
  return (
    (chao && `<path fill="${p.janelaChao[0]}" opacity="${p.janelaChao[1]}" d="${chao}"/>`) +
    (alto && `<path fill="${p.janelaParede[0]}" opacity="${p.janelaParede[1]}" d="${alto}"/>`)
  );
}

export function parede(p: Paleta, L: number, topo: number): string {
  return `<rect width="${L}" height="${topo + 2}" fill="url(#parede)"/>`;
}
export function rodape(p: Paleta, L: number, topo: number): string {
  return `<rect y="${topo - 13}" width="${L}" height="13" fill="${p.rodape[0]}"/><rect y="${topo - 14}" width="${L}" height="1.6" fill="${p.rodape[1]}"/><rect y="${topo}" width="${L}" height="4" fill="#000" opacity=".28"/>`;
}

/** fio claro com sombra e um pulso azul que corre por ele */
export function fio(p: Paleta, d: string, { grosso = 3.4, pulso = true, atraso = 0 } = {}): string {
  const cor = p.tema === 'noite' ? '#a79f8b' : '#efe6cf';
  return (
    `<path d="${d}" transform="translate(4 -2.5)" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="${grosso}"/>` +
    `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${grosso}"/>` +
    `<path d="${d}" transform="translate(-.5 -.6)" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".9"/>` +
    (pulso ? `<path class="pulso" style="animation-delay:${atraso}s" d="${d}" pathLength="100" fill="none" stroke="${p.azul}" stroke-width="${grosso}" stroke-linecap="round" stroke-dasharray="5 95" stroke-dashoffset="5"/>` : '')
  );
}
export const CSS_PULSO = '.pulso{animation:pulso 5s linear infinite}@keyframes pulso{to{stroke-dashoffset:-95}}';

/** onde o fio cruza a emenda entre as fatias, no computador */
export const X_DO_FIO = 834;

/** profundidade, em unidades do quarto, de uma linha que está `y` px acima da base da imagem */
export const fundoDe = (y: number): number => y / S;
