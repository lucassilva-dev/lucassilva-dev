/** Monta todas as fatias, em noite e dia, para computador e celular, e escreve o README. */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { contatos, hero, pessoa, projetos, stack } from './conteudo.ts';
import { TEMAS } from './cena/luz.ts';
import type { Tema } from './cena/luz.ts';
import { TELAS } from './cena/piso.ts';
import type { Tela } from './cena/piso.ts';
import { lerDias } from './dados/contribuicoes.ts';
import { gerarContagem } from './secoes/contagem.ts';
import { FATIAS, gerarContato } from './secoes/contato.ts';
import { gerarHero } from './secoes/hero.ts';
import { gerarProjeto, gerarTitulo } from './secoes/projetos.ts';
import { gerarStack } from './secoes/stack.ts';

type Fatia = { nome: string; largura: string; alt: string; link?: string; dica?: string; desenho: (tema: Tema, tela: Tela) => string };

const dias = lerDias();
const total = dias.reduce((s, d) => s + d.total, 0);
const totalEscrito = total.toLocaleString('pt-BR');

const fatias: Fatia[] = [
  { nome: 'hero', largura: '100%', alt: `${hero.titulo.join(' ')} ${hero.dia} ${hero.noite} Um carrinho percorre uma pista que escreve Lucas.`, desenho: (t, q) => gerarHero(t, q, total) },
  { nome: 'projetos', largura: '100%', alt: 'Projetos. Cada disquete abre um.', desenho: gerarTitulo },
  ...projetos.map((p, i): Fatia => ({ nome: `disquete-${i + 1}`, largura: '50%', alt: `${p.nome}: ${p.texto.join(' ')} ${p.feito}.`, link: p.link, dica: `Abrir ${p.nome}`, desenho: (t, q) => gerarProjeto(p, i, t, q) })),
  { nome: 'contagem', largura: '100%', alt: `${pessoa.cidade}: é a cidade onde eu moro e é o que esse piso faz. ${totalEscrito} contribuições em 12 meses, uma pastilha por dia.`, desenho: (t, q) => gerarContagem(dias, t, q) },
  { nome: 'stack', largura: '100%', alt: `Stack: ${stack.flat().map(([n]) => n).filter(Boolean).join(', ')}.`, desenho: gerarStack },
  ...Array.from({ length: FATIAS }, (_, i): Fatia => {
    const c = contatos[i];
    return {
      nome: `contato-${i + 1}`,
      largura: `${100 / FATIAS}%`,
      alt: c?.nome ?? 'Trocar o tema do GitHub: a luz do quarto muda junto.',
      link: c?.link ?? 'https://github.com/settings/appearance',
      dica: c ? `Falar com ${pessoa.nome.split(' ')[0]} por ${c.nome}` : 'Trocar o tema do GitHub',
      desenho: (t, q) => gerarContato(i, t, q),
    };
  }),
];

const arquivo = (nome: string, tema: Tema, tela: Tela) => `assets/${nome}-${tema}${tela === 'celular' ? '-celular' : ''}.svg`;

// ---------------------------------------------------------------- imagens

mkdirSync('assets', { recursive: true });
const escritos = new Set<string>();
for (const f of fatias) {
  for (const tema of TEMAS) {
    for (const tela of Object.keys(TELAS) as Tela[]) {
      const caminho = arquivo(f.nome, tema, tela);
      writeFileSync(caminho, f.desenho(tema, tela));
      escritos.add(caminho.slice('assets/'.length));
    }
  }
}
for (const velho of readdirSync('assets')) if (!escritos.has(velho)) rmSync(`assets/${velho}`);

// ---------------------------------------------------------------- README

const limpo = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** até esta janela entra a versão de celular: no perfil a barra lateral toma parte da tela, e em 900 px sobram 530 para o README */
const JANELA_ESTREITA = 900;

/**
 * Qual imagem entra em cada caso.
 *
 * Quando a pessoa fixa um tema na conta, o GitHub troca por inteiro toda regra que tenha "prefers-color-scheme: dark",
 * e a parte da largura se perderia: o celular apareceria no computador. Sem o espaço depois dos dois-pontos ele não
 * reconhece a regra, e o navegador lê igual. Por isso, na janela estreita, vale o tema do aparelho.
 *
 * As etiquetas se encostam de propósito: um espaço entre duas imagens abriria um vão na cena.
 */
function html(f: Fatia): string {
  const imagem = [
    '<picture',
    `  ><source media="(max-width: ${JANELA_ESTREITA}px) and (prefers-color-scheme:dark)" srcset="${arquivo(f.nome, 'noite', 'celular')}"`,
    `  ><source media="(max-width: ${JANELA_ESTREITA}px)" srcset="${arquivo(f.nome, 'dia', 'celular')}"`,
    `  ><source media="(prefers-color-scheme: dark)" srcset="${arquivo(f.nome, 'noite', 'computador')}"`,
    `  ><img src="${arquivo(f.nome, 'dia', 'computador')}" width="${f.largura}" align="top" alt="${limpo(f.alt)}"`,
    '></picture',
  ].join('\n');
  return f.link ? `<a href="${limpo(f.link)}" title="${limpo(f.dica ?? '')}"\n>${imagem}\n></a` : imagem;
}

const lista = (itens: string[]) => itens.map((i) => `- ${i}`).join('\n');
const teclas = stack.flat().map(([n]) => n).filter(Boolean);

writeFileSync(
  'README.md',
  `<!-- Gerado por gerar.ts. Para mudar textos, projetos ou links, edite conteudo.ts e rode: npm run gerar -->
<div
>${fatias.map(html).join('\n>')}
></div>

<details>
<summary>Versão em texto</summary>

**${pessoa.nome}**, ${pessoa.cargo} na ${pessoa.empresa}. Dev full-stack em ${pessoa.cidade}, Minas Gerais, formado em Sistemas de Informação pela Una.

**Projetos**

${lista(projetos.map((p) => `[${p.nome}](${p.link}): ${p.texto.join(' ')} ${p.feito}.`))}

**Stack**

${teclas.slice(0, -1).join(', ')} e ${teclas.at(-1)}.

**Contato**

${lista(contatos.map((c) => `[${c.nome}](${c.link})`))}

</details>

<details>
<summary>Como este README funciona</summary>

README não roda JavaScript, então a cena 3D é calculada antes, em TypeScript, e vira SVG.

${lista([
    'O nome é um circuito fechado, sem cruzamento. A velocidade do carro sai da curvatura da pista: `v = √(aderência × raio)`.',
    'As setas do teclado afundam com os dados dessa mesma volta, e o ponto no monitor anda junto.',
    `O piso de ${pessoa.cidade} lê o calendário de contribuições uma vez por dia, com GitHub Actions.`,
    'No tema escuro é noite no quarto. No claro entra sol pela janela. No celular vale o tema do aparelho. Quem pede menos movimento no sistema vê a cena parada.',
    'Nenhuma dependência: `npm run gerar` usa só o Node.',
  ])}

</details>
`,
);
console.log(`${escritos.size} imagens e o README prontos. ${totalEscrito} contribuições em 12 meses.`);
