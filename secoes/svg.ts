/** Moldura comum das fatias. */
import { n } from '../cena/camera.ts';

/** quem pede menos movimento no sistema recebe a cena parada */
const CALMO = '@media(prefers-reduced-motion:reduce){*{animation:none!important}EXTRA}';

type Fatia = { largura: number; altura: number; alt: string; css?: string; parado?: string; defs?: string; corpo: string };

export function svg({ largura, altura, alt, css = '', parado = '', defs = '', corpo }: Fatia): string {
  const limpo = alt.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // "slice": o Safari arredonda a altura da imagem para baixo, e sem isso sobraria uma lasca do fundo nas laterais
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(largura)} ${altura}" width="${n(largura)}" height="${altura}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${limpo}">` +
    (css ? `<style>${css}${CALMO.replace('EXTRA', parado)}</style>` : '') +
    (defs ? `<defs>${defs}</defs>` : '') +
    `${corpo}</svg>\n`
  );
}
