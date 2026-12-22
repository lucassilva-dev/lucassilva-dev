/**
 * Calendário de contribuições. Rodado direto, busca os números no GitHub e grava o .json ao lado.
 * Se a busca falhar, o .json anterior continua valendo e o README fica com a última versão boa.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { pessoa } from '../conteudo.ts';

export type Dia = { data: string; total: number };
const ARQUIVO = new URL('./contribuicoes.json', import.meta.url);

export const lerDias = (): Dia[] => (JSON.parse(readFileSync(ARQUIVO, 'utf8')) as [string, number][]).map(([data, total]) => ({ data, total }));

const CONSULTA = `query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        weeks { contributionDays { date contributionCount } }
      }
    }
  }
}`;

type Resposta = {
  data?: { user?: { contributionsCollection: { contributionCalendar: { weeks: { contributionDays: { date: string; contributionCount: number }[] }[] } } } };
  errors?: { message: string }[];
};

async function buscar(token: string): Promise<Dia[]> {
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': pessoa.usuario },
    body: JSON.stringify({ query: CONSULTA, variables: { login: pessoa.usuario } }),
  });
  if (!r.ok) throw new Error(`O GitHub respondeu ${r.status}.`);
  const { data, errors } = (await r.json()) as Resposta;
  if (errors?.length || !data?.user) throw new Error(errors?.map((e) => e.message).join('; ') ?? 'Usuário não encontrado.');
  return data.user.contributionsCollection.contributionCalendar.weeks.flatMap((s) => s.contributionDays.map((d) => ({ data: d.date, total: d.contributionCount })));
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Falta a variável GITHUB_TOKEN.');
  const dias = await buscar(token);
  writeFileSync(ARQUIVO, `[\n${dias.map((d) => JSON.stringify([d.data, d.total])).join(',\n')}\n]\n`);
  console.log(`${dias.length} dias, ${dias.reduce((s, d) => s + d.total, 0)} contribuições.`);
}
