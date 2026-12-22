/** Disquete de 3,5 polegadas. A lingueta de metal corre e deixa ver o disco. */
import { Camera, Objeto, colar, n, poligono } from '../camera.ts';
import type { P2, P3 } from '../camera.ts';
import { mistura, sombra, tom } from '../luz.ts';
import type { Paleta } from '../luz.ts';
import { largura, texto } from '../texto.ts';
import type { Projeto } from '../../conteudo.ts';

const L = 164;
const F = 170;
const A = 7;
const PLASTICO: Record<Projeto['plastico'], string> = { grafite: '#3d414f', bege: '#d8ceb4', verde: '#3f7f78', areia: '#a5966f' };

export const CSS = '.lingueta{animation:lingueta 11s ease-in-out infinite}@keyframes lingueta{0%,76%,94%,100%{transform:none}80%,90%{transform:translateX(-31px)}}';

export function disquete(cam: Camera, p: Paleta, o: Objeto, nome: string, plastico: Projeto['plastico'], atraso: number): string {
  const v = (X: number, Y: number, Z: number): P2 => cam.ver(o.no(X, Y, Z));
  const [a, b, c, d] = [-L / 2, L / 2, -F / 2, F / 2];
  const cor = PLASTICO[plastico];
  const lado = o.direita[1] < 0 ? b : a; // o lado que a câmera enxerga
  const cantos: P3[] = [a, b].flatMap((x) => [c, d].flatMap((y): P3[] => [o.no(x, y, 0), o.no(x, y, A)]));
  const topo = tom(p, cor, [0, 0, 1]);
  const metal = p.tema === 'noite' ? '#7f8794' : '#c9ced6';
  const papel = tom(p, '#f6edd8', [0, 0, 1]);
  const tinta = '#23262f';
  const corpo = `M4 0H${L - 13}L${L} 13V${F - 4}Q${L} ${F} ${L - 4} ${F}H4Q0 ${F} 0 ${F - 4}V4Q0 0 4 0Z`;
  const letra = Math.min(27, (27 * (L - 46)) / largura(nome, 'mao', 27));

  const face = (fill: string, q: P2[]) => `<path fill="${fill}" stroke="${fill}" stroke-width=".8" stroke-linejoin="round" d="${poligono(q)}"/>`;

  return (
    sombra(cam, p, cantos).chao +
    face(tom(p, cor, o.normal([lado === b ? 1 : -1, 0, 0])), [v(lado, c, 0), v(lado, d, 0), v(lado, d, A), v(lado, c, A)]) +
    face(tom(p, cor, o.normal([0, -1, 0])), [v(a, c, 0), v(b, c, 0), v(b, c, A), v(a, c, A)]) +
    `<g transform="${colar(cam, o, [a, d, A], [1, 0, 0], [0, -1, 0])}">` +
    `<path d="${corpo}" fill="${topo}"/><path d="${corpo}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.4"/>` +
    // rebaixo, fenda e disco
    `<rect x="36" y="1" width="98" height="54" rx="2" fill="${mistura(topo, '#000000', 0.18)}"/>` +
    `<clipPath id="fenda"><rect x="70" y="8" width="24" height="38" rx="3"/></clipPath><rect x="70" y="8" width="24" height="38" rx="3" fill="#08080c"/>` +
    `<g clip-path="url(#fenda)"><circle cx="${L / 2}" cy="92" r="82" fill="#3a2a22"/><path d="M66 12L98 46" stroke="#a98463" stroke-width="7" opacity=".5"/></g>` +
    // a janela da lingueta só se alinha com a fenda quando ela corre
    `<g class="lingueta" style="animation-delay:${atraso}s"><path fill-rule="evenodd" fill="${metal}" d="M50 1H128V54H50ZM101 8V46H117V8Z"/><path d="M50 1V54M128 1V54" stroke="#fff" stroke-opacity=".4"/><path d="M50 53.4H128" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/></g>` +
    // etiqueta escrita à mão
    `<path d="M14 66H${L - 14}V${F - 3}H14Z" fill="${papel}"/><path d="M14 66H${L - 14}V77H14Z" fill="${tom(p, '#c2473a', [0, 0, 1])}"/>` +
    `<path d="M22 118H${L - 22}M22 138H${L - 22}M22 158H${L - 22}" stroke="${tinta}" stroke-opacity=".2"/>` +
    `<path transform="rotate(-2 ${L / 2} 110)" fill="${tinta}" d="${texto(nome, 'mao', letra, L / 2, 112, { ancora: 'meio' })}"/>` +
    `<path d="M5 ${F - 15}h6v8h-6zM${L - 11} ${F - 15}h6v8h-6z" fill="#000" opacity=".5"/><path d="M12 9l5 8h-10z" fill="#000" opacity=".25"/></g>`
  );
}
