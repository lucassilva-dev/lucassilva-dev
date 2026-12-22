import { contatos } from '../conteudo.ts';
import { Camera, n } from '../cena/camera.ts';
import { PALETAS } from '../cena/luz.ts';
import type { Paleta, Tema } from '../cena/luz.ts';
import { PONTA, interruptor, plugue, regua } from '../cena/objetos/regua.ts';
import { CSS_PULSO, TELAS, X_DO_FIO, fio, fundoPiso } from '../cena/piso.ts';
import type { Tela } from '../cena/piso.ts';
import { texto } from '../cena/texto.ts';
import { clicavel } from './projetos.ts';
import { svg } from './svg.ts';

/** cinco fatias lado a lado: quatro tomadas e o interruptor */
export const FATIAS = 5;
const LARGURA = TELAS.computador.largura / FATIAS;
export const X_DAS_TOMADAS = contatos.map((_, i) => LARGURA * (i + 0.5));
export const CONTATO_NO_CELULAR = TELAS.celular.largura / TELAS.computador.largura;

const ALTURA = 216;

/** a cena inteira é uma só; cada fatia leva os pedaços que aparecem nela */
function pecas(p: Paleta): { de: number; ate: number; d: string }[] {
  const cam = new Camera(ALTURA);
  const chave = interruptor(cam, p);
  const [rx, ry] = PONTA(cam);
  const [sx, sy] = chave.saida;
  const [ex, ey] = chave.entrada;
  const teto = -40; // sobra acima da imagem, para o celular
  return [
    { de: sx - 6, ate: 846, d: fio(p, `M${X_DO_FIO} ${teto}V0C${X_DO_FIO} 34 ${n(ex + 40)} ${n(ey - 6)} ${n(ex - 4)} ${n(ey)}`, { atraso: 0 }) },
    { de: rx - 8, ate: sx + 12, d: fio(p, `M${n(sx + 5)} ${n(sy)}C${n(sx - 18)} ${n(sy + 3)} ${n(rx + 26)} ${n(ry + 14)} ${n(rx - 4)} ${n(ry)}`, { pulso: false }) },
    { de: 0, ate: rx + 40, d: regua(cam, p, X_DAS_TOMADAS, [1, 2, 3].map((k) => k * LARGURA)) },
    ...X_DAS_TOMADAS.map((x, i) => {
      const { corpo, saida } = plugue(cam, p, x);
      return { de: x - 60, ate: x + 60, d: corpo + fio(p, `M${n(x)} ${teto}V0C${n(x)} ${n(saida[1] * 0.5)} ${n(saida[0])} ${n(saida[1] * 0.4)} ${n(saida[0])} ${n(saida[1] + 3)}`, { atraso: -i * 1.2 }) };
    }),
    { de: sx - 12, ate: 846, d: chave.corpo },
  ];
}

export function gerarContato(i: number, tema: Tema, tela: Tela): string {
  const p = PALETAS[tema];
  const celular = tela === 'celular';
  const { largura: total, fileira } = TELAS[tela];
  const L = total / FATIAS;
  const altura = fileira * 4;
  const x0 = i * LARGURA;
  const contato = contatos[i];
  const nome = contato?.nome ?? 'Tema';
  const cena = pecas(p).filter((q) => q.ate > x0 && q.de < x0 + LARGURA).map((q) => q.d).join('');
  const k = celular ? CONTATO_NO_CELULAR : 1;
  const corpo = celular ? 14.6 : 20;
  const y = celular ? 122 : 176;
  return svg({
    largura: L,
    altura,
    alt: contato ? contato.nome : `Troque o tema do GitHub. Agora é ${tema}: a luz do quarto muda junto.`,
    css: CSS_PULSO,
    corpo:
      fundoPiso(p, tela, { x: i * L, largura: L, altura, semente: 61 }) +
      `<g transform="translate(${n(-i * L)} 0) scale(${n(k, 4)})">${cena}</g>` +
      clicavel(p, nome, corpo, L / 2, y, 'meio') +
      (contato || celular ? '' : `<path fill="${p.noChao}" d="${texto('e a luz muda junto', 'texto', 15, L / 2, y + 26, { ancora: 'meio' })}"/>`),
  });
}
