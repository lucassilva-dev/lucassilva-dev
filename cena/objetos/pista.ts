/** A pista em relevo e o carrinho. O carro é uma pilha de fatias chatas: girando juntas, viram um volume. */
import { C, Camera, S, n } from '../camera.ts';
import { RAIO, mistura } from '../luz.ts';
import type { Paleta } from '../luz.ts';
import { DESENHO, LARGADA, PISTA, arcoSvg } from '../piloto.ts';

const ALTO = 6;
export const DEFS =
  `<path id="pista" d="${DESENHO}" pathLength="10000"/>` +
  '<linearGradient id="farol" gradientUnits="userSpaceOnUse" x1="16" x2="165"><stop stop-color="#fff3cf" stop-opacity=".6"/><stop offset=".35" stop-color="#fff3cf" stop-opacity=".22"/><stop offset="1" stop-color="#fff3cf" stop-opacity="0"/></linearGradient>';

export function pista(cam: Camera, p: Paleta): string {
  const noite = p.tema === 'noite';
  const usa = (attrs: string) => `<use href="#pista" ${attrs}/>`;
  const camada = (z: number, dentro: string) => `<g transform="${cam.chao(z)}" fill="none" stroke-linejoin="round">${dentro}</g>`;
  const queda = (ALTO / -RAIO[2]) * 1.3;

  const zebras = PISTA.flatMap((t) => (t.tipo === 'arco' && t.raio < 40 ? [...(t.raio > 16 ? [t.raio - 11.6] : []), t.raio + 11.6].map((r) => arcoSvg(t, r)) : [])).join('');
  const [x, y] = LARGADA;
  const xadrez = Array.from({ length: 18 }, (_, i) => [i % 3, Math.floor(i / 3)] as const).filter(([a, b]) => (a + b) % 2 === 0).map(([a, b]) => `M${n(x + a * 4.4)} ${n(y - 13.2 + b * 4.4)}h4.4v4.4h-4.4z`).join('');
  const rastro = (tamanho: number, grosso: number, forca: number, cor: string) => usa(`class="rastro" stroke="${cor}" stroke-opacity="${forca}" stroke-width="${grosso}" stroke-dasharray="0 ${10000 - tamanho} ${tamanho} 0"`);

  return (
    camada(0, usa(`x="${n(RAIO[0] * queda)}" y="${n(RAIO[1] * queda)}" stroke="#000" stroke-opacity="${n(p.sombra * 0.9, 2)}" stroke-width="30"`)) +
    [[0, mistura(p.lateral, '#000000', 0.5)], [1.6, p.lateral], [3.2, p.lateral], [4.8, mistura(p.lateral, p.borda, 0.12)]].map(([z, cor]) => camada(z as number, usa(`stroke="${cor}" stroke-width="29.5"`))).join('') +
    camada(
      ALTO,
      usa(`stroke="${p.borda}" stroke-width="29.5"`) + usa(`stroke="${p.asfalto}" stroke-width="26.6"`) +
        `<path d="${zebras}" stroke="${p.borda}" stroke-width="3.6"/><path d="${zebras}" stroke="${p.azul}" stroke-width="3.6" stroke-dasharray="6 6"/>` +
        usa(`stroke="${p.borda}" stroke-opacity=".3" stroke-width="1.1" stroke-dasharray="14 18"`) +
        `<path d="M${n(x)} ${n(y - 13.2)}h13.2v26.4h-13.2z" fill="${p.asfalto}"/><path d="${xadrez}" fill="${p.borda}"/>` +
        rastro(3200, 3, 0.42, p.azul) + rastro(1500, 14, noite ? 0.16 : 0.1, p.azul) + rastro(1500, 4.4, 0.75, p.azul) + rastro(460, 15, noite ? 0.3 : 0.14, p.azul) + rastro(460, 5, 1, p.azulClaro),
    ) +
    carro(cam, p)
  );
}

function carro(cam: Camera, p: Paleta): string {
  const escuro = (k: number) => mistura(p.azul, '#050914', k);
  const claro = (k: number) => mistura(p.azul, '#ffffff', k);
  const casco = 'M-17-6.6Q-18-8-15-8L9-7.6Q19-6 19.5 0Q19 6 9 7.6L-15 8Q-18 8-17 6.6Z';
  const rodas = (cor: string) => `<path d="M-15-9.2h8v4h-8zM-15 5.2h8v4h-8zM6-9h8v4h-8zM6 5h8v4h-8z" fill="${cor}"/>`;
  const fatias: [altura: number, desenho: string][] = [
    [0.2, p.tema === 'noite' ? '<path d="M17-4L150-54Q176 0 150 54L17 4Z" fill="url(#farol)"/>' : ''],
    [0.4, '<path d="M-18-9H16Q22 0 16 9H-18Z" opacity=".5"/>'],
    [1.5, rodas('#07080d')],
    [3, rodas('#1b1d27')],
    [4, `<path d="${casco}" fill="${escuro(0.55)}"/>`],
    [5.3, `<path d="${casco}" fill="${escuro(0.35)}"/><g class="freio"><path d="M-18.8-7h3.2v4.8h-3.2zM-18.8 2.2h3.2V7h-3.2z" fill="#ff4a3d"/></g>`],
    [6.6, `<path d="${casco}" fill="${escuro(0.12)}"/><path d="M15-5.6l3 1v2.4h-3zM15 5.6l3-1V2.2h-3z" fill="#fff6d8"/>`],
    [7.8, `<path d="${casco}" fill="${claro(0.08)}"/><path d="M-17-1.6H19V1.6H-17Z" fill="${p.borda}"/>`],
    [9.4, '<path d="M-11-6Q-12 0-11 6L3 5.4Q8 0 3-5.4Z" fill="#0b1230"/>'],
    [10.8, '<path d="M-10-5.4Q-11 0-10 5.4L2 4.8Q6 0 2-4.8Z" fill="#1a2550"/>'],
    [12, `<path d="M-9-4.8H0Q2 0 0 4.8H-9Z" fill="${claro(0.22)}"/><path d="M-9-1.4H.8V1.4H-9Z" fill="${p.borda}"/>`],
    [12.2, `<path d="M-19-8.4h4.2V8.4h-4.2z" fill="${p.borda}"/>`],
  ];
  return `<g transform="${cam.chao(ALTO)}">${fatias.filter(([, d]) => d).map(([z, d]) => `<g transform="translate(0 ${n((z * C) / S)})"><g class="carro">${d}</g></g>`).join('')}</g>`;
}
