import type { Dia } from '../dados/contribuicoes.ts';
import { pessoa } from '../conteudo.ts';
import { C, Camera, Objeto, S, colar, n, poligono } from '../cena/camera.ts';
import type { P2, P3 } from '../cena/camera.ts';
import { PALETAS, RAIO, fecho, mistura, tom } from '../cena/luz.ts';
import type { Tema } from '../cena/luz.ts';
import { CSS_PULSO, TELAS, X_DO_FIO, fio, fundoPiso } from '../cena/piso.ts';
import type { Tela } from '../cena/piso.ts';
import { largura, texto } from '../cena/texto.ts';
import { descida } from './projetos.ts';
import { svg } from './svg.ts';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const milhar = (v: number): string => v.toLocaleString('pt-BR');

/** a onda passa pela torre da semana; a base fica no lugar e o topo acompanha a altura */
const CSS =
  '.face,.topo,.sombra{animation:9s ease-in-out infinite}.face{animation-name:face}.topo{animation-name:topo}.sombra{animation-name:sombra}' +
  '@keyframes face{0%,60%,83%,100%{transform:none}67%{transform:scaleY(.05)}78%{transform:scaleY(1.06)}}' +
  '@keyframes topo{0%,60%,83%,100%{transform:none}67%{transform:translateY(calc(var(--h)*.95))}78%{transform:translateY(calc(var(--h)*-.06))}}' +
  '@keyframes sombra{0%,60%,83%,100%{opacity:1}67%{opacity:.06}}';

export function gerarContagem(dias: Dia[], tema: Tema, tela: Tela): string {
  const p = PALETAS[tema];
  const noite = tema === 'noite';
  const celular = tela === 'celular';
  const { largura: L, fileira } = TELAS[tela];
  const H = fileira * (celular ? 13 : 9);
  const cam = new Camera(H);
  const piso = p.piso[1];

  // o calendário do GitHub começa no domingo; o celular mostra só a metade mais recente
  const semanas = Math.ceil(dias.length / 7);
  const corte = celular ? Math.max(0, semanas - 27) : 0;
  const colunas = semanas - corte;
  const total = dias.reduce((s, d) => s + d.total, 0);
  const maior = Math.max(1, ...dias.map((d) => d.total));

  const u = celular ? 351 / colunas : 800 / colunas;
  const fundo = 7 * u;
  const altoMax = celular ? 126 : 140;
  const o = new Objeto(celular ? 17 : 22, (celular ? 88 : 88) / S, celular ? -17 : -12.5);
  const v = (X: number, Y: number, Z = 0): P2 => cam.ver(o.no(X, Y, Z));
  const comprido = colunas * u;

  const casas = dias.map((d, i) => ({ ...d, semana: Math.floor(i / 7) - corte, dia: i % 7 })).filter((d) => d.semana >= 0);
  const cheias = casas.filter((d) => d.total > 0).map((d) => ({ ...d, alto: Math.max(1.6, (d.total / maior) * altoMax), x: d.semana * u, y: (6 - d.dia) * u }));

  // sombras agrupadas de cinco em cinco semanas, para baixarem junto com as torres
  const grupos = new Map<number, { d: string; soma: number; n: number }>();
  for (const t of cheias.filter((t) => t.alto > 14)) {
    const pe: P3[] = [o.no(t.x, t.y), o.no(t.x + u, t.y), o.no(t.x + u, t.y + u), o.no(t.x, t.y + u)];
    const queda = (t.alto / -RAIO[2]) * 0.55;
    const forma = fecho(pe.flatMap(([x, y]): P2[] => [[x, y], [x + RAIO[0] * queda, y + RAIO[1] * queda]]));
    const g = grupos.get(Math.floor(t.semana / 5)) ?? { d: '', soma: 0, n: 0 };
    grupos.set(Math.floor(t.semana / 5), { d: g.d + poligono(forma.map(([x, y]) => cam.ver([x, y, 0]))), soma: g.soma + t.semana, n: g.n + 1 });
  }
  const sombras = [...grupos.values()].map((g) => `<g opacity="${n(p.sombra * 0.8, 2)}"><path class="sombra" style="animation-delay:${n((g.soma / g.n) * 0.05, 2)}s" d="${g.d}"/></g>`).join('');

  const vazias = casas.filter((d) => !d.total).map((d) => {
    const [x, y] = [d.semana * u, (6 - d.dia) * u];
    return poligono([v(x + 0.6, y + 0.6), v(x + u - 0.6, y + 0.6), v(x + u - 0.6, y + u - 0.6), v(x + 0.6, y + u - 0.6)]);
  }).join('');

  const barro = mistura(piso, '#ffffff', 0.2);
  const torres = cheias
    .sort((a, b) => o.no(b.x, b.y)[1] - o.no(a.x, a.y)[1])
    .map((t) => {
      const [a, b, c, d] = [t.x + 0.7, t.x + u - 0.7, t.y + 0.7, t.y + u - 0.7];
      const forca = (t.total / maior) ** 0.55;
      const cor = mistura(barro, p.azul, forca);
      const h = n(t.alto * C);
      const atraso = `animation-delay:${n(t.semana * 0.05 + (6 - t.dia) * 0.02, 2)}s`;
      const face = (de: P2, ate: P2, pintura: string) =>
        `<g transform="matrix(${n(ate[0] - de[0], 2)} ${n(ate[1] - de[1], 2)} 0 1 ${n(de[0])} ${n(de[1])})"><path class="face" style="${atraso}" fill="${pintura}" d="M0 0V-${h}H1V0Z"/></g>`;
      return (
        face(v(a, d), v(a, c), tom(p, cor, o.normal([-1, 0, 0]))) +
        face(v(a, c), v(b, c), mistura(tom(p, cor, o.normal([0, -1, 0])), '#05060f', 0.12)) +
        `<path class="topo" style="--h:${h}px;${atraso}" fill="${mistura(tom(p, cor, [0, 0, 1]), '#ffffff', (noite ? 0.3 : 0.12) * forca)}" d="${poligono([v(a, c, t.alto), v(b, c, t.alto), v(b, d, t.alto), v(a, d, t.alto)])}"/>`
      );
    })
    .join('');

  // meses e totais pintados no chão, acompanhando a bandeja
  let nomes = '';
  let totais = '';
  let livre = -Infinity;
  dias.forEach((d, i) => {
    const semana = i / 7 - corte;
    const novoMes = i === 0 || d.data.slice(5, 7) !== dias[i - 1]!.data.slice(5, 7);
    if (!novoMes) return;
    const doMes = dias.filter((q) => q.data.slice(0, 7) === d.data.slice(0, 7));
    const x = Math.max(0, semana) * u + 1;
    if (semana + doMes.length / 7 < 1.5 || (i === 0 && doMes.length < 21) || x < livre || x > comprido - 14) return;
    const soma = milhar(doMes.reduce((s, q) => s + q.total, 0));
    nomes += texto(MESES[+d.data.slice(5, 7) - 1]!, 'texto', 17, x, 26);
    totais += texto(soma, 'titulo', 21, x, 50);
    livre = x + Math.max(30, largura(soma, 'titulo', 21) + 6);
  });

  // a torre mais alta ganha legenda, sem sair da imagem nem subir no título
  const pico = cheias.reduce((m, t) => (t.alto > m.alto ? t : m), cheias[0] ?? { alto: 0, x: 0, y: 0, total: 0 });
  const legenda = `${milhar(pico.total)} num dia só`;
  const meia = largura(legenda, 'titulo', 16) / 2;
  const lx = Math.min(L - meia - (celular ? 12 : 30), Math.max(meia + 12, v(pico.x + u / 2, pico.y)[0] - 8));
  // e fica acima de qualquer torre que esteja debaixo dela
  const ly = Math.min(...cheias.map((t) => v(t.x + u / 2, t.y + u, t.alto)).filter(([x]) => Math.abs(x - lx) < meia + u).map(([, y]) => y), H) - 13;

  const [gx, gy] = v(comprido - u * 3, fundo * 0.4);
  const frase = [`É a cidade onde eu moro e é o que esse piso faz:`, `${milhar(total)} contribuições em 12 meses, uma pastilha por dia.`];
  const fraseCelular = ['É a cidade onde eu moro e é o que', `esse piso faz: ${milhar(total)} contribuições em`, '12 meses, uma pastilha por dia.'];

  return svg({
    largura: L,
    altura: H,
    alt: `${pessoa.cidade}: ${milhar(total)} contribuições em 12 meses. O dia mais cheio teve ${milhar(pico.total)}.`,
    css: CSS + (celular ? '' : CSS_PULSO),
    defs: `<radialGradient id="g"><stop stop-color="${p.azul}" stop-opacity="${noite ? 0.6 : 0.34}"/><stop offset=".5" stop-color="${p.azul}" stop-opacity="${noite ? 0.2 : 0.1}"/><stop offset="1" stop-color="${p.azul}" stop-opacity="0"/></radialGradient>`,
    corpo:
      fundoPiso(p, tela, { largura: L, altura: H, semente: 41 }) +
      `<ellipse cx="${n(gx)}" cy="${n(gy)}" rx="${celular ? 190 : 300}" ry="${celular ? 130 : 170}" fill="url(#g)"/>` +
      sombras +
      (celular ? '' : fio(p, descida(X_DO_FIO, H), { atraso: -2 })) +
      `<path d="${poligono([v(-4, -4), v(comprido + 4, -4), v(comprido + 4, fundo + 4), v(-4, fundo + 4)])}" fill="${mistura(piso, '#000000', 0.5)}"/>` +
      `<path d="${vazias}" fill="${mistura(piso, '#ffffff', noite ? 0.08 : 0.11)}"/>` +
      torres +
      `<g transform="${colar(cam, o, [0, 0, 0], [1, 0, 0], [0, -1, 0])}" fill="${p.noChao}"><path d="${nomes}"/><path d="${totais}"/></g>` +
      `<path fill="${p.noChao}" d="${texto(legenda, 'titulo', 16, lx, ly, { ancora: 'meio' })}"/>` +
      `<path fill="${p.noChao}" d="${celular ? texto(pessoa.cidade, 'titulo', 38, 18, 62, { espaco: -0.7 }) + fraseCelular.map((l, i) => texto(l, 'texto', 16.5, 19, 92 + i * 22)).join('') : texto(pessoa.cidade, 'titulo', 43, 36, 66, { espaco: -0.6 }) + frase.map((l, i) => texto(l, 'texto', 19.5, 37, 100 + i * 25)).join('')}"/>`,
  });
}
