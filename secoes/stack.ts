import { stack } from '../conteudo.ts';
import { C, Camera, Objeto, S, colar, n, poligono, unitario } from '../cena/camera.ts';
import type { P2, P3 } from '../cena/camera.ts';
import { PALETAS, mistura, sombra, tom } from '../cena/luz.ts';
import type { Tema } from '../cena/luz.ts';
import { CSS_PULSO, TELAS, X_DO_FIO, fio, fundoPiso } from '../cena/piso.ts';
import type { Tela } from '../cena/piso.ts';
import { largura, texto } from '../cena/texto.ts';
import { CONTATO_NO_CELULAR, X_DAS_TOMADAS } from './contato.ts';
import { descida } from './projetos.ts';
import { svg } from './svg.ts';

/** no celular as mesmas teclas se arrumam em fileiras de três */
function fileiras(celular: boolean): [string, number][][] {
  if (!celular) return stack;
  const teclas = stack.flat().filter(([nome]) => nome);
  const linhas: [string, number][][] = [];
  for (let i = 0; i < teclas.length; i += 3) linhas.push(teclas.slice(i, i + 3).map(([nome]) => [nome, 1 + nome.length * 0.055]));
  return linhas;
}

const RITMO = 0.42; // segundos entre uma tecla e a próxima
const DESCANSO = 2.4;

export function gerarStack(tema: Tema, tela: Tela): string {
  const p = PALETAS[tema];
  const celular = tela === 'celular';
  const { largura: L, fileira } = TELAS[tela];
  const H = fileira * (celular ? 10 : 7);
  const cam = new Camera(H);
  const linhas = fileiras(celular);

  const passo = celular ? 56 : 66;
  const borda = celular ? 11 : 17;
  const W = celular ? 352 : 748;
  const F = linhas.length * passo + borda * 2 - 6;
  const [frente, fundo] = celular ? [11, 24] : [14, 34];
  const alto = celular ? 13 : 17;
  const o = new Objeto(celular ? 195 : 411, (celular ? 26 : 32) / S, celular ? 3 : 4);
  const rampa = (y: number) => frente + ((fundo - frente) * y) / F;
  const v = (X: number, Y: number, Z: number): P2 => cam.ver(o.no(X, Y, Z));
  const pinte = (cor: string, nr: P3) => tom(p, cor, o.normal(nr));
  const inclinado = unitario([0, -(fundo - frente) / F, 1]);
  const m = W / 2;
  const topo = pinte(p.plastico, inclinado);
  const poco = mistura(topo, '#000000', 0.58);
  const cantos: P3[] = [-m, m].flatMap((x): P3[] => [o.no(x, 0, 0), o.no(x, 0, frente), o.no(x, F, 0), o.no(x, F, fundo)]);

  const base =
    sombra(cam, p, cantos).chao +
    `<path fill="${pinte(p.plastico, [1, 0, 0])}" d="${poligono([v(m, 0, 0), v(m, F, 0), v(m, F, fundo), v(m, 0, frente)])}"/>` +
    `<path fill="${pinte(p.plastico, [0, -1, 0])}" d="${poligono([v(-m, 0, 0), v(m, 0, 0), v(m, 0, frente), v(-m, 0, frente)])}"/>` +
    `<path fill="${topo}" d="${poligono([v(-m, 0, frente), v(m, 0, frente), v(m, F, fundo), v(-m, F, fundo)])}"/>` +
    `<path d="${poligono([v(-m, 0, frente), v(m, 0, frente)]).slice(0, -1)}" stroke="#fff" stroke-opacity=".4" stroke-width="1.4"/>` +
    `<path fill="${poco}" d="${poligono(([[-m + borda - 4, borda - 5], [m - borda + 4, borda - 5], [m - borda + 4, F - borda + 5], [-m + borda - 4, F - borda + 5]] as const).map(([x, y]) => v(x, y, rampa(y) + 0.2)))}"/>`;

  const total = linhas.flat().filter(([nome]) => nome).length;
  const ciclo = total * RITMO + DESCANSO;
  let vez = 0;
  let recortes = '';
  const teclas = linhas.map((linha, l) => {
    const unidades = linha.reduce((s, [, w]) => s + w, 0);
    let x = -m + borda;
    return linha.map(([nome, w], c) => {
      const cheio = ((W - borda * 2) * w) / unidades;
      const [a, b] = [x + 2.5, x + cheio - 2.5];
      const y0 = borda + (linhas.length - 1 - l) * passo;
      const [d, e] = [y0 - 2, y0 + passo - 8];
      x += cheio;
      const i = celular ? 4 : 5.5;
      const pe = (y: number) => rampa(y) + 0.3;
      const cima = (y: number) => rampa(y) + alto;
      const cor = mistura(p.plastico, nome && (c + l) % 2 === 0 ? '#ffffff' : '#7a7568', nome && (c + l) % 2 === 0 ? 0.3 : 0.32);
      const alvo = [v(a + i, d + i, cima(d + i)), v(b - i, d + i, cima(d + i)), v(b - i, e - i * 0.7, cima(e)), v(a + i, e - i * 0.7, cima(e))];
      const lados =
        `<path fill="${pinte(cor, [1, 0, 0.3])}" d="${poligono([v(b, d, pe(d)), v(b, e, pe(e)), v(b - i, e - i * 0.7, cima(e)), v(b - i, d + i, cima(d + i))])}"/>` +
        `<path fill="${mistura(pinte(cor, [0, -1, 0.3]), '#000000', 0.06)}" d="${poligono([v(a, d, pe(d)), v(b, d, pe(d)), v(b - i, d + i, cima(d + i)), v(a + i, d + i, cima(d + i))])}"/>`;
      const tampa = pinte(cor, inclinado);
      if (!nome) return `${lados}<path fill="${tampa}" d="${poligono(alvo)}"/>`;

      // a tecla desce para dentro do teclado: o recorte esconde o que passou da base
      const id = `t${vez}`;
      const [q0, q1, q2, q3] = [v(a, d, pe(d)), v(b, d, pe(d)), v(b, e, pe(e)), v(a, e, pe(e))];
      recortes += `<clipPath id="${id}"><path d="${poligono([q0, q1, q2, [q2[0] + 6, q2[1] - 60], [q3[0] - 6, q3[1] - 60], [q0[0] - 1, q3[1]]])}"/></clipPath>`;
      const letra = Math.min(celular ? 21 : 24, ((celular ? 21 : 24) * (b - a - i * 2 - 8)) / largura(nome, 'titulo', celular ? 21 : 24));
      const atraso = `animation-delay:${n(vez++ * RITMO, 2)}s`;
      const miolo = e - d - i * 1.7;
      const plano = colar(cam, o, [a + i, e - i * 0.7, cima(e)], [1, 0, 0], [0, -1, (rampa(d) - rampa(e)) / (e - d)]);
      const [cx, cy] = [(b - a) / 2 - i, miolo / 2 + letra * 0.34];
      return (
        `<g clip-path="url(#${id})"><g class="tecla" style="${atraso}">${lados}<path fill="${tampa}" d="${poligono(alvo)}"/><path d="${poligono(alvo.slice(0, 2)).slice(0, -1)}" stroke="#fff" stroke-opacity=".35"/>` +
        `<path class="acesa" style="${atraso}" fill="${p.azul}" d="${poligono(alvo)}"/>` +
        `<g transform="${plano}"><path fill="#1b1d25" d="${texto(nome, 'titulo', letra, cx, cy, { ancora: 'meio' })}"/><path class="acesa" style="${atraso}" fill="#fff" d="${texto(nome, 'titulo', letra, cx, cy, { ancora: 'meio' })}"/></g></g></g>`
      );
    }).join('');
  }).join('');

  const pc = (s: number) => n((100 * s) / ciclo, 2);
  const css =
    `.tecla,.acesa{animation:${n(ciclo, 2)}s infinite}.tecla{animation-name:tecla}.acesa{opacity:0;animation-name:acesa}` +
    `@keyframes tecla{0%,${pc(0.36)}%,100%{transform:none}${pc(0.07)}%,${pc(0.24)}%{transform:translateY(${n(alto * 0.55 * C)}px)}}` +
    `@keyframes acesa{0%,${pc(0.55)}%,100%{opacity:0}${pc(0.05)}%,${pc(0.26)}%{opacity:1}}`;

  // os fios dos contatos saem de baixo do teclado e descem para a próxima fatia
  const k = celular ? CONTATO_NO_CELULAR : 1;
  const grosso = celular ? 2 : 3.4;
  const saidas = X_DAS_TOMADAS.map((x, i) => fio(p, `M${n(x * k + 8)} ${H - (celular ? 60 : 92)}C${n(x * k + 8)} ${H - 34} ${n(x * k)} ${H - 36} ${n(x * k)} ${H}`, { grosso, pulso: false, atraso: -i })).join('');
  const energia = celular
    ? fio(p, `M330 ${H - 70}C346 ${H - 34} ${n(X_DO_FIO * k)} ${H - 50} ${n(X_DO_FIO * k)} ${H}`, { grosso, pulso: false })
    : fio(p, descida(X_DO_FIO, H), { atraso: -3 });

  return svg({
    largura: L,
    altura: H,
    alt: `Stack: ${stack.flat().map(([nome]) => nome).filter(Boolean).join(', ')}.`,
    css: css + (celular ? '' : CSS_PULSO),
    defs: recortes,
    corpo:
      fundoPiso(p, tela, { largura: L, altura: H, semente: 51 }) + saidas + energia + base + teclas +
      `<path fill="${p.noChao}" d="${celular ? texto('Stack', 'titulo', 38, 18, 62, { espaco: -0.7 }) + texto('O que eu uso no trabalho e nos projetos.', 'texto', 16.5, 19, 92) : texto('Stack', 'titulo', 43, 36, 66, { espaco: -0.6 }) + texto('O que eu uso no trabalho e nos projetos.', 'texto', 19.5, 37, 96)}"/>`,
  });
}
