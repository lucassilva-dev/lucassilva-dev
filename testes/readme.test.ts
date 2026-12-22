import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { projetos } from '../conteudo.ts';
import { PALETAS, TEMAS } from '../cena/luz.ts';
import { PISTA } from '../cena/piloto.ts';
import { TELAS } from '../cena/piso.ts';
import { largura } from '../cena/texto.ts';

const nomes = readdirSync('assets');
const ler = (nome: string) => readFileSync(`assets/${nome}`, 'utf8');
const KB = 1024;

test('cada fatia pesa no máximo 40 KB comprimida', () => {
  for (const nome of nomes) assert.ok(gzipSync(ler(nome)).length <= 40 * KB, `${nome} passou do limite`);
});

test('o README todo pesa no máximo 250 KB em cada versão', () => {
  for (const tema of TEMAS) {
    for (const fim of [`-${tema}.svg`, `-${tema}-celular.svg`]) {
      const soma = nomes.filter((n) => n.endsWith(fim)).reduce((s, n) => s + gzipSync(ler(n)).length, 0);
      assert.ok(soma > 0 && soma <= 250 * KB, `${fim}: ${Math.round(soma / KB)} KB`);
    }
  }
});

test('nenhuma imagem usa script, arquivo externo, filtro ou fonte', () => {
  for (const nome of nomes) {
    const semRaiz = ler(nome).replace('http://www.w3.org/2000/svg', '');
    assert.doesNotMatch(semRaiz, /<script|<image|<foreignObject|<filter|<text|@import|https?:/i, nome);
    assert.doesNotMatch(semRaiz, /NaN|undefined|Infinity/, nome);
  }
});

test('quem pede menos movimento vê a cena parada', () => {
  for (const nome of nomes) {
    const s = ler(nome);
    if (s.includes('@keyframes')) assert.match(s, /prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}/, nome);
  }
});

test('cada fatia cobre a caixa inteira, mesmo quando o navegador arredonda a altura', () => {
  for (const nome of nomes) assert.match(ler(nome), /^<svg[^>]* preserveAspectRatio="xMidYMid slice"/, nome);
});

test('o corte entre as fatias cai sempre em cima do rejunte', () => {
  for (const nome of nomes.filter((n) => !n.startsWith('hero'))) {
    const altura = Number(/height="(\d+)"/.exec(ler(nome))![1]);
    const { fileira } = nome.includes('-celular') ? TELAS.celular : TELAS.computador;
    assert.equal(altura % fileira, 0, `${nome} tem ${altura} px`);
  }
});

test('todo texto passa de 4,5:1 de contraste', () => {
  const luz = (h: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const contraste = (a: string, b: string) => {
    const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m);
    return (x! + 0.05) / (y! + 0.05);
  };
  for (const tema of TEMAS) {
    const p = PALETAS[tema];
    for (const [letra, fundo] of [[p.letra, p.parede[0]], [p.letra, p.parede[1]], [p.letra2, p.parede[0]], [p.letra2, p.parede[1]], [p.noChao, p.piso[1]]] as const) {
      assert.ok(contraste(letra, fundo) >= 4.5, `${tema}: ${letra} em ${fundo} dá ${contraste(letra, fundo).toFixed(2)}`);
    }
  }
});

test('a pista fecha e nenhuma faixa encosta em outra', () => {
  const pontos = PISTA.flatMap((t) => Array.from({ length: 24 }, (_, i): [number, number] => {
    const k = i / 24;
    if (t.tipo === 'reta') return [t.de[0] + (t.ate[0] - t.de[0]) * k, t.de[1] + (t.ate[1] - t.de[1]) * k];
    const a = t.a0 + (t.a1 - t.a0) * k;
    return [t.centro[0] + t.raio * Math.cos(a), t.centro[1] + t.raio * Math.sin(a)];
  }));
  const passo = pontos.map((p, i) => Math.hypot(p[0] - pontos.at(i - 1)![0], p[1] - pontos.at(i - 1)![1]));
  assert.ok(Math.max(...passo) < 60, 'a pista tem um buraco');
  const ate = passo.reduce<number[]>((s, d) => [...s, (s.at(-1) ?? 0) + d], []);
  const volta = ate.at(-1)!;
  pontos.forEach((a, i) => pontos.slice(i + 1).forEach((b, k) => {
    const pelaPista = Math.abs(ate[i + 1 + k]! - ate[i]!);
    if (Math.min(pelaPista, volta - pelaPista) < 60) return;
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 29.5, `faixas coladas perto de ${a.map(Math.round)}`);
  }));
});

test('o README só aponta para imagens que existem, e toda imagem tem descrição', () => {
  const md = readFileSync('README.md', 'utf8');
  const usadas = [...md.matchAll(/(?:src|srcset)="([^"]+)"/g)].map((m) => m[1]!);
  assert.equal(new Set(usadas).size, nomes.length);
  for (const u of usadas) assert.ok(existsSync(u), u);
  for (const [tag] of md.matchAll(/<img[^>]*>/g)) assert.match(tag, /alt="[^"]{4,}"/);
});

test('fixar um tema na conta do GitHub não troca a versão de celular pela de computador', () => {
  type Fonte = { media: string; imagem: string };
  type Modo = 'auto' | 'light' | 'dark';
  /** o que o script da página de perfil faz com as regras de cada <picture> */
  const github = (fontes: Fonte[], modo: Modo): Fonte[] =>
    modo === 'auto' ? fontes : fontes.map((f) => {
      const tema = /prefers-color-scheme: (light|dark)/.exec(f.media)?.[1];
      return tema ? { ...f, media: tema === modo ? 'all' : 'not all' } : f;
    });
  const vale = (media: string, janela: number, sistema: string) =>
    media.split(' and ').every((r) => {
      const maximo = /^\(max-width: (\d+)px\)$/.exec(r);
      const cor = /^\(prefers-color-scheme: ?(light|dark)\)$/.exec(r);
      assert.ok(maximo || cor || r === 'all' || r === 'not all', `regra desconhecida: ${r}`);
      return maximo ? janela <= Number(maximo[1]) : cor ? cor[1] === sistema : r === 'all';
    });

  const imagens = [...readFileSync('README.md', 'utf8').matchAll(/<picture([\s\S]*?)<\/picture/g)].map(([, dentro]) => ({
    fontes: [...dentro!.matchAll(/media="([^"]+)" srcset="([^"]+)"/g)].map((m): Fonte => ({ media: m[1]!, imagem: m[2]! })),
    resto: /<img src="([^"]+)"/.exec(dentro!)![1]!,
  }));
  assert.ok(imagens.length > 0);
  for (const { fontes, resto } of imagens) {
    for (const modo of ['auto', 'light', 'dark'] as const) for (const sistema of ['light', 'dark']) for (const janela of [360, 768, 1012, 1920]) {
      const usada = github(fontes, modo).find((f) => vale(f.media, janela, sistema))?.imagem ?? resto;
      const estreita = janela < 900;
      const tema = estreita || modo === 'auto' ? sistema : modo;
      assert.match(usada, new RegExp(`-${tema === 'dark' ? 'noite' : 'dia'}${estreita ? '-celular' : ''}\\.svg$`), `GitHub ${modo}, sistema ${sistema}, janela ${janela}`);
    }
  }
});

test('o texto dos projetos cabe ao lado do disquete', () => {
  for (const p of projetos) {
    for (const linha of p.texto) {
      assert.ok(222 + largura(linha, 'texto', 16.5) <= TELAS.computador.largura / 2 - 14, `"${linha}" não cabe no computador`);
      assert.ok(14 + largura(linha, 'texto', 15.6) <= TELAS.celular.largura / 2 - 6, `"${linha}" não cabe no celular`);
    }
    assert.ok(14 + largura(p.nome, 'titulo', 17.5) <= TELAS.celular.largura / 2 - 6, `"${p.nome}" não cabe no celular`);
  }
});
