/**
 * Tudo o que muda no README mora aqui: textos, projetos, stack e links.
 * Edite, rode `npm run gerar` e o README.md e as imagens saem prontos.
 */

export const pessoa = {
  usuario: 'lucassilva-dev',
  nome: 'Lucas Silva',
  cargo: 'Desenvolvedor Full Stack Pleno',
  empresa: 'TOTVS',
  cidade: 'Contagem',
};

export const hero = {
  titulo: ['O computador da foto', 'continua ligado.'],
  tituloCelular: ['O computador da', 'foto continua', 'ligado.'],
  dia: 'De dia, sou dev full-stack na TOTVS.',
  noite: 'De noite, ensino esse PC a jogar sozinho.',
};

export type Projeto = {
  nome: string;
  /** linhas curtas ao lado do disquete */
  texto: [string, string];
  feito: string;
  link: string;
  plastico: 'grafite' | 'bege' | 'verde' | 'areia';
};

export const projetos: Projeto[] = [
  {
    nome: 'League of Bronze',
    texto: ['Campeonato amador de', 'League of Legends.'],
    feito: 'Next.js e Supabase',
    link: 'https://www.leagueofbronze.xyz',
    plastico: 'grafite',
  },
  {
    nome: 'deceive-ptBR',
    texto: ['Aparece offline no LoL', 'e no VALORANT.'],
    feito: 'C#',
    link: 'https://github.com/lucassilva-dev/deceive-ptBR',
    plastico: 'bege',
  },
  {
    nome: 'consultorio-demo',
    texto: ['Site e painel de um', 'consultório fictício.'],
    feito: 'JavaScript',
    link: 'https://github.com/lucassilva-dev/consultorio-demo',
    plastico: 'verde',
  },
  {
    nome: 'amigo-oculto',
    texto: ['Sorteia e manda os', 'e-mails de Natal.'],
    feito: 'PowerShell',
    link: 'https://github.com/lucassilva-dev/amigo-oculto',
    plastico: 'areia',
  },
];

/** fileiras do teclado: nome da tecla e largura relativa */
export const stack: [string, number][][] = [
  [['C#', 1.15], ['.NET', 1.25], ['Angular', 1.6], ['React', 1.45], ['Next.js', 1.55]],
  [['TypeScript', 2.05], ['Node.js', 1.6], ['Python', 1.55], ['SQL Server', 1.8]],
  [['Docker', 1.55], ['Git', 1.05], ['', 2.85], ['MySQL', 1.55]],
];

export const contatos = [
  { nome: 'E-mail', link: 'mailto:lucasfullstackdeveloper@gmail.com' },
  { nome: 'LinkedIn', link: 'https://www.linkedin.com/in/lucassilvadev/' },
  { nome: 'WhatsApp', link: 'https://api.whatsapp.com/send?phone=5531989545015' },
  { nome: 'Instagram', link: 'https://www.instagram.com/luucas_sillva_/' },
];
