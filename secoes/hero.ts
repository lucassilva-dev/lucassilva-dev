import { hero } from '../conteudo.ts';
import { Camera, S, n } from '../cena/camera.ts';
import { PALETAS } from '../cena/luz.ts';
import type { Tema } from '../cena/luz.ts';
import * as Monitor from '../cena/objetos/monitor.ts';
import * as Pista from '../cena/objetos/pista.ts';
import { saidaDoCabo, teclado } from '../cena/objetos/teclado.ts';
import { CSS_VOLTA, VOLTA } from '../cena/piloto.ts';
import { CSS_PULSO, TELAS, X_DO_FIO, fio, janela, parede, piso, rodape, sorteio } from '../cena/piso.ts';
import type { Tela } from '../cena/piso.ts';
import { texto } from '../cena/texto.ts';
import { svg } from './svg.ts';

/** os objetos são montados na cena do computador; no celular cada um ganha outro lugar e tamanho */
const MONTAGEM = {
  computador: { altura: 690, topo: 204, pista: [0, 0, 1], monitor: [0, 0, 1], teclado: [0, 0, 1] },
  celular: { altura: 648, topo: 228, pista: [6, 330, 0.461], monitor: [-217, 141, 0.745], teclado: [-86, 194, 0.56] },
} as const;

export function gerarHero(tema: Tema, tela: Tela, voltas: number): string {
  const p = PALETAS[tema];
  const m = MONTAGEM[tela];
  const L = TELAS[tela].largura;
  const celular = tela === 'celular';
  const cena = new Camera(MONTAGEM.computador.altura);
  const poe = ([x, y, k]: readonly [number, number, number], d: string) => (k === 1 ? d : `<g transform="translate(${x} ${y}) scale(${k})">${d}</g>`);
  /** onde fica a parede no sistema de cada objeto */
  const ateAParede = ([, y, k]: readonly [number, number, number]) => (cena.altura - (m.topo - y) / k) / S;

  const [ax, ay] = saidaDoCabo(cena);
  const [bx, by] = cena.ver(Monitor.LUGAR.no(-30, 40, 2));
  const cabo = fio(p, `M${n(ax)} ${n(ay)}C${n(ax + 30)} ${n(ay - 44)} ${n(bx - 96)} ${n(by - 58)} ${n(bx)} ${n(by)}`, { grosso: 3, pulso: false });
  const [cx, cy] = cena.ver(Monitor.LUGAR.no(70, 120, 4));
  const forca = fio(p, `M${n(cx)} ${n(cy)}C${n(cx + 40)} ${n(cy - 6)} ${X_DO_FIO} ${n(cy + 10)} ${X_DO_FIO} ${n(cy + 70)}V${m.altura}`);

  const rnd = sorteio(11);
  const poeira = Array.from({ length: 12 }, () => {
    const [x, y, r, a, d] = [0.12 + rnd() * 0.5, 0.08 + rnd() * 0.52, rnd(), rnd() * 22, 9 + rnd() * 6];
    return `<circle class="poeira" style="animation-delay:-${n(a)}s;animation-duration:${n(d)}s" cx="${n(x * L)}" cy="${n(m.topo + y * (m.altura - m.topo))}" r="${[0.9, 1.1, 1.4][Math.floor(r * 3)]}"/>`;
  }).join('');

  const linhas = celular ? hero.tituloCelular : hero.titulo;
  const frases = tema === 'noite' ? [hero.noite, hero.dia] : [hero.dia, hero.noite];
  const letreiro = celular
    ? `<path fill="${p.letra}" d="${linhas.map((l, i) => texto(l, 'titulo', 38, 19, 50 + i * 40, { espaco: -0.7 })).join('')}"/><path fill="${p.letra2}" d="${quebra(frases[0]!).map((l, i) => texto(l, 'texto', 16.5, 20, 162 + i * 21)).join('')}"/>`
    : `<path fill="${p.letra}" d="${linhas.map((l, i) => texto(l, 'titulo', 43, 36, 60 + i * 44, { espaco: -0.6 })).join('')}"/><path fill="${p.letra2}" d="${frases.map((l, i) => texto(l, 'texto', 19.5, 37, 137 + i * 25)).join('')}"/>`;

  return svg({
    largura: L,
    altura: m.altura,
    alt: `${hero.titulo.join(' ')} ${hero.dia} ${hero.noite}`,
    css: CSS_VOLTA + Monitor.CSS.replace('VOLTA', n(VOLTA, 2)) + CSS_PULSO + '.poeira{animation:poeira 11s ease-in-out infinite alternate}@keyframes poeira{0%{transform:none;opacity:0}30%,70%{opacity:.8}100%{transform:translate(26px,-34px);opacity:0}}',
    parado: '.esq,.dir,.freio{opacity:0}',
    defs:
      Pista.DEFS + Monitor.DEFS(p) +
      `<linearGradient id="parede" x2="0" y2="1"><stop stop-color="${p.parede[0]}"/><stop offset="1" stop-color="${p.parede[1]}"/></linearGradient>` +
      `<linearGradient id="piso" x2="0" y2="1"><stop stop-color="${p.piso[0]}"/><stop offset=".75" stop-color="${p.piso[1]}"/></linearGradient>`,
    corpo:
      parede(p, L, m.topo) +
      `<rect y="${m.topo}" width="${L}" height="${m.altura - m.topo}" fill="url(#piso)"/>` +
      // a janela entra por baixo do rejunte: a luz está no piso, não em cima dele
      janela(new Camera(m.altura), p, (m.altura - m.topo) / S, celular) +
      piso(p, tela, { largura: L, altura: m.altura, topo: m.topo, semente: 7 }) +
      rodape(p, L, m.topo) +
      `<g fill="${p.poeira}">${poeira}</g>` +
      poe(m.monitor, Monitor.monitor(cena, p, { parede: ateAParede(m.monitor), voltas, atras: celular ? '' : forca + cabo, sombraNaParede: !celular })) +
      poe(m.teclado, teclado(cena, p, ateAParede(m.teclado))) +
      poe(m.pista, Pista.pista(cena, p)) +
      letreiro,
  });
}

/** quebra a frase em até duas linhas para caber no celular */
function quebra(f: string, max = 26): string[] {
  const i = f.length <= max ? -1 : f.lastIndexOf(' ', max);
  return i < 0 ? [f] : [f.slice(0, i), f.slice(i + 1)];
}


