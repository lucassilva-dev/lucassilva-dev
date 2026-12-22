/**
 * Câmera ortográfica. Nela, toda face plana vira uma transformação afim, e é por isso que
 * a tela do monitor pode ter animação própria e continuar colada na face 3D.
 *
 * Eixos do quarto: x para a direita, y para o fundo, z para cima.
 */
export type P2 = [number, number];
export type P3 = [number, number, number];

export const INCLINACAO = (40 * Math.PI) / 180;
export const S = Math.sin(INCLINACAO); // quanto o chão encurta na tela
export const C = Math.cos(INCLINACAO); // quanto a altura encurta na tela
const PARA_A_CAMERA: P3 = [0, -C, S];

/** número curto, para o SVG pesar pouco */
export const n = (v: number, casas = 1): string => {
  const s = v.toFixed(casas);
  const t = s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  return t === '-0' || t === '' ? '0' : t;
};

export const poligono = (p: P2[], casas = 1): string =>
  'M' + p.map(([x, y]) => `${n(x, casas)} ${n(y, casas)}`).join('L') + 'Z';

export const menos = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const vezes = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const ponto = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unitario = (a: P3): P3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const visivel = (normal: P3): boolean => ponto(normal, PARA_A_CAMERA) > 1e-6;
export const profundidade = (p: P3): number => ponto(p, PARA_A_CAMERA);

export class Camera {
  altura: number;
  constructor(altura: number) {
    this.altura = altura;
  }
  /** ponto do quarto para ponto da imagem */
  ver([x, y, z]: P3): P2 {
    return [x, this.altura - y * S - z * C];
  }
  /** grupo em que se desenha direto no chão, visto de cima */
  chao(z = 0): string {
    return `matrix(1 0 0 ${n(-S, 4)} 0 ${n(this.altura - z * C, 2)})`;
  }
}

/** Objeto girado sobre o chão, com eixos próprios: X direita, Y para trás, Z para cima. */
export class Objeto {
  origem: P3;
  direita: P3;
  tras: P3;
  constructor(x: number, y: number, graus = 0) {
    const a = (graus * Math.PI) / 180;
    this.origem = [x, y, 0];
    this.direita = [Math.cos(a), -Math.sin(a), 0];
    this.tras = [Math.sin(a), Math.cos(a), 0];
  }
  no(X: number, Y: number, Z = 0): P3 {
    const { origem: o, direita: r, tras: b } = this;
    return [o[0] + X * r[0] + Y * b[0], o[1] + X * r[1] + Y * b[1], o[2] + Z];
  }
  /** normal local para normal do quarto */
  normal([x, y, z]: P3): P3 {
    return [x * this.direita[0] + y * this.tras[0], x * this.direita[1] + y * this.tras[1], z];
  }
}

/** Matriz que cola um desenho plano (u para a direita, v para baixo) numa face do objeto. */
export function colar(cam: Camera, obj: Objeto, origem: P3, u: P3, v: P3): string {
  const mais = (d: P3): P3 => [origem[0] + d[0], origem[1] + d[1], origem[2] + d[2]];
  const o = cam.ver(obj.no(...origem));
  const a = cam.ver(obj.no(...mais(u)));
  const b = cam.ver(obj.no(...mais(v)));
  return `matrix(${[a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]].map((k) => n(k, 4)).join(' ')} ${n(o[0], 2)} ${n(o[1], 2)})`;
}
