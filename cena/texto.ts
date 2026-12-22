/** Letra vira contorno. O README não baixa fonte nenhuma e fica igual em qualquer aparelho. */
import { readFileSync } from 'node:fs';
import { n } from './camera.ts';

type Fonte = { upm: number; glifos: Record<string, [number, string]>; kern: Record<string, number> };
export type NomeFonte = 'titulo' | 'texto' | 'pixel' | 'mao';

const ler = (arquivo: string): Fonte => JSON.parse(readFileSync(new URL(`./fontes/${arquivo}.json`, import.meta.url), 'utf8'));
const FONTES: Record<NomeFonte, Fonte> = {
  titulo: ler('familjen-700'),
  texto: ler('familjen-500'),
  pixel: ler('jersey-10'),
  mao: ler('mao'),
};

type Opcoes = { ancora?: 'inicio' | 'meio' | 'fim'; espaco?: number };

const passo = (f: Fonte, s: string, i: number): number => {
  const g = f.glifos[s[i]!];
  if (!g) throw new Error(`A letra "${s[i]}" não existe nesta fonte.`);
  return g[0] + (f.kern[s.slice(i, i + 2)] ?? 0);
};

export function largura(s: string, fonte: NomeFonte, tamanho: number, espaco = 0): number {
  const f = FONTES[fonte];
  let w = 0;
  for (let i = 0; i < s.length; i++) w += passo(f, s, i);
  return (w * tamanho) / f.upm + espaco * Math.max(0, s.length - 1);
}

/** devolve o atributo `d` do texto com a linha de base em (x, y) */
export function texto(s: string, fonte: NomeFonte, tamanho: number, x: number, y: number, { ancora = 'inicio', espaco = 0 }: Opcoes = {}): string {
  const f = FONTES[fonte];
  const k = tamanho / f.upm;
  const w = largura(s, fonte, tamanho, espaco);
  let cx = x - (ancora === 'meio' ? w / 2 : ancora === 'fim' ? w : 0);
  let d = '';
  for (let i = 0; i < s.length; i++) {
    let par = 0;
    d += f.glifos[s[i]!]![1].replace(/-?\d+/g, (v) => n(par++ % 2 ? y - Number(v) * k : cx + Number(v) * k)).replace(/ -/g, '-');
    cx += passo(f, s, i) * k + espaco;
  }
  return d;
}
