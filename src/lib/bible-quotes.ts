export interface Quote {
  quote: string;
  author: string;
}

export const BIBLE_QUOTES: Quote[] = [
  {
    quote: "Tudo posso naquele que me fortalece.",
    author: "Filipenses 4:13",
  },
  {
    quote: "O Senhor é o meu pastor; nada me faltará.",
    author: "Salmos 23:1",
  },
  {
    quote: "Confie no Senhor de todo o seu coração e não se apoie em seu próprio entendimento.",
    author: "Provérbios 3:5",
  },
  {
    quote: "Porque sou eu que conheço os planos que tenho para vocês, diz o Senhor, planos de fazê-los prosperar e não de lhes causar dano, planos de dar-lhes esperança e um futuro.",
    author: "Jeremias 29:11",
  },
  {
    quote: "O amor é paciente, o amor é bondoso. Não inveja, não se vangloria, não se orgulha.",
    author: "1 Coríntios 13:4",
  },
  {
    quote: "Alegrem-se sempre no Senhor. Novamente direi: Alegrem-se!",
    author: "Filipenses 4:4",
  },
  {
    quote: "Portanto, não se preocupem com o amanhã, pois o amanhã trará as suas próprias preocupações. Basta a cada dia o seu próprio mal.",
    author: "Mateus 6:34",
  },
  {
    quote: "Combati o bom combate, terminei a corrida, guardei a fé.",
    author: "2 Timóteo 4:7",
  },
];

/**
 * Seleciona uma citação com base no dia do ano para garantir que mude diariamente.
 * @returns A citação do dia.
 */
export function getDailyQuote(): Quote {
  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 0);
  const diff = today.getTime() - startOfYear.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  // Usa o dia do ano para selecionar um índice de forma consistente
  const index = dayOfYear % BIBLE_QUOTES.length;
  return BIBLE_QUOTES[index];
}