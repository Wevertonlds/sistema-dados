export interface Quote {
  quote: string;
  author: string;
}

export type QuoteThemeKey = "RELIGION" | "COACHING" | "MEDITATION" | "GENERAL";

export const QUOTE_THEMES: Record<QuoteThemeKey, { name: string; quotes: Quote[] }> = {
  RELIGION: {
    name: "Religião (Versículos Bíblicos)",
    quotes: [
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
    ],
  },
  COACHING: {
    name: "Coaching e Produtividade",
    quotes: [
      {
        quote: "A melhor maneira de prever o futuro é criá-lo.",
        author: "Peter Drucker",
      },
      {
        quote: "O sucesso é a soma de pequenos esforços repetidos dia após dia.",
        author: "Robert Collier",
      },
      {
        quote: "A disciplina é a ponte entre metas e realizações.",
        author: "Jim Rohn",
      },
      {
        quote: "Se você não está disposto a arriscar, esteja disposto a uma vida comum.",
        author: "Jim Rohn",
      },
      {
        quote: "Aja como se fosse impossível falhar.",
        author: "Charles Kettering",
      },
    ],
  },
  MEDITATION: {
    name: "Meditação e Calma",
    quotes: [
      {
        quote: "A paz vem de dentro. Não a procure fora.",
        author: "Buda",
      },
      {
        quote: "O presente é o único tempo que temos para viver, amar e aprender.",
        author: "Thich Nhat Hanh",
      },
      {
        quote: "Não se prenda ao passado, não sonhe com o futuro, concentre a mente no momento presente.",
        author: "Buda",
      },
      {
        quote: "A respiração é a âncora que te conecta ao momento presente.",
        author: "Jon Kabat-Zinn",
      },
    ],
  },
  GENERAL: {
    name: "Motivacional Geral",
    quotes: [
      {
        quote: "A persistência realiza o impossível.",
        author: "Provérbio Chinês",
      },
      {
        quote: "O único lugar onde o sucesso vem antes do trabalho é no dicionário.",
        author: "Vidal Sassoon",
      },
      {
        quote: "A vida é 10% o que acontece com você e 90% como você reage a isso.",
        author: "Charles R. Swindoll",
      },
      {
        quote: "Comece onde você está. Use o que você tem. Faça o que você pode.",
        author: "Arthur Ashe",
      },
    ],
  },
};

/**
 * Seleciona uma citação com base no tema e no dia do ano para garantir que mude diariamente.
 * @param themeKey A chave do tema de citação selecionado.
 * @returns A citação do dia.
 */
export function getDailyQuote(themeKey: QuoteThemeKey): Quote {
  const quotes = QUOTE_THEMES[themeKey]?.quotes || QUOTE_THEMES.RELIGION.quotes;
  
  if (quotes.length === 0) {
    return { quote: "Nenhuma citação encontrada para este tema.", author: "Sistema" };
  }

  const today = new Date();
  const startOfYear = new Date(today.getFullYear(), 0, 0);
  const diff = today.getTime() - startOfYear.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);

  // Usa o dia do ano para selecionar um índice de forma consistente
  const index = dayOfYear % quotes.length;
  return quotes[index];
}