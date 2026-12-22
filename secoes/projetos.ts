import type { Projeto } from '../conteudo.ts';
import { Camera, Objeto, S, n } from '../cena/camera.ts';
import { PALETAS } from '../cena/luz.ts';
import type { Paleta, Tema } from '../cena/luz.ts';
import { CSS as CSS_DISQUETE, disquete } from '../cena/objetos/disquete.ts';
import { CSS_PULSO, TELAS, X_DO_FIO, fio, fundoPiso } from '../cena/piso.ts';
import type { Tela } from '../cena/piso.ts';
import { largura, texto } from '../cena/texto.ts';
import { svg } from './svg.ts';

/** trecho do fio que desce de uma emenda à outra, sempre entrando e saindo na vertical */
export const descida = (x: number, h: number, folga = 5): string => `M${n(x)} 0C${n(x)} ${n(h * 0.2)} ${n(x - folga)} ${n(h * 0.3)} ${n(x - folga)} ${n(h * 0.5)}S${n(x)} ${n(h * 0.8)} ${n(x)} ${h}`;

/** nome sublinhado de azul: é o jeito de dizer que dá para clicar */
export function clicavel(p: Paleta, nome: string, corpo: number, x: number, y: number, ancora: 'inicio' | 'meio' = 'inicio'): string {
  const w = largura(nome, 'titulo', corpo);
  const x0 = ancora === 'meio' ? x - w / 2 : x;
  return `<path d="M${n(x0)} ${n(y + corpo * 0.3)}h${n(w)}" stroke="${p.tema === 'noite' ? '#7d9dff' : '#14309c'}" stroke-width="${n(corpo * 0.12)}"/><path fill="${p.noChao}" d="${texto(nome, 'titulo', corpo, x0, y)}"/>`;
}

export function gerarTitulo(tema: Tema, tela: Tela): string {
  const p = PALETAS[tema];
  const { largura: L, fileira } = TELAS[tela];
  const celular = tela === 'celular';
  const altura = fileira * (celular ? 3 : 2);
  return svg({
    largura: L,
    altura,
    alt: 'Projetos. Cada disquete abre um.',
    css: celular ? '' : CSS_PULSO,
    corpo:
      fundoPiso(p, tela, { largura: L, altura, semente: 21 }) +
      (celular ? '' : fio(p, descida(X_DO_FIO, altura), { atraso: 1 })) +
      `<path fill="${p.noChao}" d="${celular ? texto('Projetos', 'titulo', 38, 18, 62, { espaco: -0.7 }) + texto('Cada disquete abre um.', 'texto', 16.5, 19, 92) : texto('Projetos', 'titulo', 43, 36, 66, { espaco: -0.6 }) + texto('Cada disquete abre um.', 'texto', 19.5, 37, 96)}"/>`,
  });
}

const GIRO = [-8, 6, 7, -6];

export function gerarProjeto(projeto: Projeto, i: number, tema: Tema, tela: Tela): string {
  const p = PALETAS[tema];
  const { largura: total, fileira } = TELAS[tela];
  const celular = tela === 'celular';
  const L = total / 2;
  const altura = fileira * (celular ? 6 : 4);
  const coluna = i % 2;
  const atraso = [-1, -6.5, -9.2, -3.8][i % 4]!;
  const cam = new Camera(216);
  const o = new Objeto(118, (216 - 110) / S, GIRO[i % 4]);
  const peca = disquete(cam, p, o, projeto.nome, projeto.plastico, atraso);

  const corpo = celular
    ? `<g transform="translate(${n(97.5 - 118 * 0.82)} ${n(76 - 110 * 0.82)}) scale(.82)">${peca}</g>` +
      clicavel(p, projeto.nome, 17.5, 14, 172) +
      `<path fill="${p.noChao}" d="${projeto.texto.map((l, k) => texto(l, 'texto', 14.2, 14, 198 + k * 18)).join('')}${texto(projeto.feito, 'titulo', 13.5, 14, 239)}"/>`
    : (coluna ? fio(p, descida(X_DO_FIO - L, altura), { atraso: -i }) : '') +
      peca +
      clicavel(p, projeto.nome, 21, 222, 84) +
      `<path fill="${p.noChao}" d="${projeto.texto.map((l, k) => texto(l, 'texto', 16.5, 222, 115 + k * 21)).join('')}${texto(projeto.feito, 'titulo', 15, 222, 164)}"/>`;

  return svg({
    largura: L,
    altura,
    alt: `${projeto.nome}: ${projeto.texto.join(' ')} Feito com ${projeto.feito}.`,
    css: CSS_DISQUETE + (!celular && coluna ? CSS_PULSO : ''),
    corpo: fundoPiso(p, tela, { x: coluna * L, largura: L, altura, semente: 31 + (i >> 1) }) + corpo,
  });
}
