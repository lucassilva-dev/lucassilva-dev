/** O monitor de tubo da foto. A tela mostra a mesma volta que acontece no chão. */
import { Camera, Objeto, colar, n } from '../camera.ts';
import type { P3 } from '../camera.ts';
import { anelRedondo, casca, elipse, mistura, pinta, sombra, tom } from '../luz.ts';
import type { Paleta } from '../luz.ts';
import { AMOSTRAS, VMAX } from '../piloto.ts';
import { texto } from '../texto.ts';

const L = 232;
const A = 184;
const PE = 30;
export const LUGAR = new Objeto(664, 556, 27);

/** cantos de tubo: retângulo levemente estufado */
const tubo = (x: number, y: number, w: number, h: number, k = 3): string =>
  `M${x + 7} ${y + 1}Q${x + w / 2} ${y - k} ${x + w - 7} ${y + 1}Q${x + w - 1} ${y + 1} ${x + w - 1} ${y + 8}Q${x + w + k} ${y + h / 2} ${x + w - 1} ${y + h - 8}Q${x + w - 1} ${y + h - 1} ${x + w - 7} ${y + h - 1}Q${x + w / 2} ${y + h + k} ${x + 7} ${y + h - 1}Q${x + 1} ${y + h - 1} ${x + 1} ${y + h - 8}Q${x - k} ${y + h / 2} ${x + 1} ${y + 8}Q${x + 1} ${y + 1} ${x + 7} ${y + 1}Z`;

export const DEFS = (p: Paleta): string => {
  const noite = p.tema === 'noite';
  const forca = noite ? [0.66, 0.36, 0.1] : [0.16, 0.08, 0.02];
  return (
    `<radialGradient id="tela" cx=".36" cy=".34" r=".95"><stop stop-color="#2748e8"/><stop offset="1" stop-color="#0b1550"/></radialGradient>` +
    `<radialGradient id="clarao"><stop stop-color="${p.azul}" stop-opacity="${forca[0]}"/><stop offset=".3" stop-color="${p.azul}" stop-opacity="${forca[1]}"/><stop offset=".65" stop-color="${p.azul}" stop-opacity="${forca[2]}"/><stop offset="1" stop-color="${p.azul}" stop-opacity="0"/></radialGradient>` +
    '<linearGradient id="brilho" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>'
  );
};

export const CSS =
  '.cursor{animation:cursor VOLTAs linear infinite}@keyframes cursor{to{transform:translateX(160px)}}' +
  '.pisca{animation:pisca 5.3s infinite}@keyframes pisca{0%,7%,9%,52%,54%,100%{opacity:1}8%{opacity:.84}53%{opacity:.92}}' +
  '.varre{animation:varre 7s linear infinite}@keyframes varre{from{transform:translateY(-40px)}to{transform:translateY(150px)}}';

type Opcoes = { parede: number; voltas: number; atras?: string; sombraNaParede: boolean };

export function monitor(cam: Camera, p: Paleta, { parede, voltas, atras = '', sombraNaParede }: Opcoes): string {
  const noite = p.tema === 'noite';
  const o = LUGAR;
  const cz = PE + A / 2;
  const anel = (w: number, h: number, r: number, dz = 0) => anelRedondo(w, h, r, cz + dz);
  const [mx, my] = o.origem;

  const casco: P3[] = [[4, anel(L, A, 13)], [46, anel(L, A, 13)], [178, anel(L - 104, A - 86, 22, 2)]].flatMap(([y, a]) => (a as [number, number][]).map(([x, z]) => o.no(x, y as number, z)));
  const s = sombra(cam, p, [...casco, ...elipse(84, 60, 60).map(([x, y]) => o.no(x, y))], parede);

  const [gx, gy] = cam.ver([mx - 74, my - 96, 0]);
  const [rx, ry] = cam.ver(o.no(0, -20));
  const clarao =
    `<g class="pisca"><ellipse cx="${n(gx)}" cy="${n(gy)}" rx="340" ry="196" fill="url(#clarao)" transform="rotate(-10 ${n(gx)} ${n(gy)})"/>` +
    `<ellipse rx="128" ry="104" fill="url(#clarao)" opacity="${noite ? 1 : 0.9}" transform="matrix(1 .31 0 1 ${n(rx - 2)} ${n(ry + 74)})"/></g>`;

  const pedestal = casca(cam, o, p, mistura(p.plastico, '#20222c', 0.62), [[0, elipse(84, 60, 60)], [7, elipse(82, 58, 60)], [12, elipse(56, 42, 60)], [PE + 8, elipse(44, 34, 60)]], 'z');
  const corpo = casca(cam, o, p, p.plastico, [[4, anel(L, A, 13)], [46, anel(L, A, 13)], [46.1, anel(L - 16, A - 14, 13)], [112, anel(L - 34, A - 34, 18, 2)], [178, anel(L - 104, A - 86, 22, 2)]], 'y');
  const moldura = casca(cam, o, p, p.plastico, [[0, anel(L - 9, A - 9, 9)], [4, anel(L, A, 13)]], 'y');
  const respiros = Array.from({ length: 14 }, (_, i) => -78 + i * 12)
    .map((x) => 'M' + [o.no(x, 66, cz + A / 2 - 9.5), o.no(x * 0.93, 100, cz + A / 2 - 14.5)].map((q) => cam.ver(q).map((v) => n(v)).join(' ')).join('L'))
    .join('');

  return (
    (sombraNaParede ? s.parede : '') + s.chao + clarao + atras + pinta(pedestal) + pinta(corpo) + pinta(moldura, false) +
    `<path d="${respiros}" stroke="#000" stroke-opacity=".34" stroke-width="2.2" stroke-linecap="round"/>` +
    `<g transform="${colar(cam, o, [-L / 2, 0, PE + A], [1, 0, 0], [0, 0, -1])}">${frente(p, voltas)}</g>`
  );
}

function frente(p: Paleta, voltas: number): string {
  const noite = p.tema === 'noite';
  const cara = tom(p, p.plastico, LUGAR.normal([0, -1, 0]));
  const cor = noite ? mistura(cara, p.azul, 0.1) : cara;
  const [x, y, w, h] = [20, 18, L - 40, A - 62];
  const e = 0.15;
  const velocidade = AMOSTRAS.map((a, i) => `${n(x + 16 + (160 * i) / (AMOSTRAS.length - 1))} ${n(y + h - 9 - (24 * a.velocidade) / VMAX)}`).join('L');
  const linhas = Array.from({ length: Math.ceil((h + 6) / 3) }, (_, i) => `M${x - 4} ${y - 2 + i * 3}h${w + 8}`).join('');
  return (
    `<rect x="4.5" y="4.5" width="${L - 9}" height="${A - 9}" rx="9" fill="${cor}"/><rect x="4.5" y="4.5" width="${L - 9}" height="${A - 9}" rx="9" fill="url(#brilho)" opacity="${noite ? 0.5 : 0.9}"/>` +
    `<path d="${tubo(x - 7, y - 7, w + 14, h + 14)}" fill="${mistura(cor, '#000000', 0.3)}"/><path d="${tubo(x - 7, y - 3, w + 14, h + 10)}" fill="${mistura(cor, '#ffffff', 0.22)}" opacity=".55"/><path d="${tubo(x - 3, y - 3, w + 6, h + 6)}" fill="#05070f"/>` +
    `<clipPath id="vidro"><path d="${tubo(x, y, w, h)}"/></clipPath><g clip-path="url(#vidro)"><path d="${tubo(x, y, w, h)}" fill="url(#tela)"/>` +
    // o mapa usa o mesmo caminho e a mesma animação do carro: por isso o ponto anda junto
    `<g transform="translate(${x + 59} ${y + 84}) scale(${e} ${n(-e * 0.84, 3)})"><use href="#pista" fill="none" stroke="#c3d1ff" stroke-width="20" stroke-linejoin="round"/><g class="carro"><circle r="38" fill="#0b1550"/><circle r="28" fill="#fff"/></g></g>` +
    `<path fill="#b9c9ff" d="${texto('PILOTO', 'pixel', 14, x + 10, y + 20)}${texto('VOLTA', 'pixel', 14, x + 10, y + 50)}"/><path fill="#fff" d="${texto('PC', 'pixel', 19, x + 10, y + 35)}${texto(String(voltas), 'pixel', 19, x + 10, y + 65)}"/>` +
    `<path d="M${velocidade}" fill="none" stroke="#8fa8ff" stroke-width="1.4" stroke-linejoin="round"/><path d="M${x + 16} ${y + h - 7.5}h160" stroke="#8fa8ff" stroke-width=".7" opacity=".6"/><rect class="cursor" x="${x + 15.3}" y="${y + h - 34}" width="1.6" height="27" fill="#fff"/>` +
    `<path d="${linhas}" stroke="#000" opacity=".2"/><rect class="varre" x="${x - 4}" y="${y - 4}" width="${w + 8}" height="26" fill="#fff" opacity=".05"/><path d="M${x + 4} ${y + 4}h${n(w * 0.52)}L${n(x + w * 0.3)} ${y + h}H${x + 4}Z" fill="#fff" opacity=".055"/></g>` +
    // queixo: friso, botões, luz e o nome da "marca"
    `<path d="M8 ${A - 30}H${L - 8}" stroke="#000" stroke-opacity=".28" stroke-width="1.4"/><path d="M8 ${A - 28.8}H${L - 8}" stroke="#fff" stroke-opacity=".25" stroke-width=".9"/>` +
    `<rect x="${L - 42}" y="${A - 23}" width="20" height="10" rx="2.5" fill="${mistura(cor, '#000000', 0.18)}"/><rect x="${L - 41}" y="${A - 22.5}" width="18" height="7.5" rx="2" fill="${mistura(cor, '#ffffff', 0.25)}"/><circle cx="${L - 54}" cy="${A - 18}" r="2.6" fill="${noite ? p.azulClaro : p.azul}"/>` +
    [0, 1, 2, 3].map((i) => `<rect x="${L - 104 + i * 11}" y="${A - 20}" width="7" height="4" rx="1" opacity=".28"/>`).join('') +
    `<path fill-opacity=".5" d="${texto('lucassilva', 'titulo', 10, 18, A - 14.5, { espaco: 0.3 })}"/>`
  );
}


