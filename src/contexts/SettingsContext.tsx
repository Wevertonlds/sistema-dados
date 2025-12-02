import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useTheme } from "next-themes";
import { getDailyQuote, Quote, QuoteThemeKey, QUOTE_THEMES } from "@/lib/quotes";

export type PrimaryColor = {
  name: string;
  hsl: string;
};

interface Settings {
  systemName: string;
  loginSubtitle: string;
  primaryColor: PrimaryColor;
  loginBackgroundGradient: {
    startColor: PrimaryColor;
    endColor: PrimaryColor;
  };
  quoteTextColorGradient: {
    startColor: PrimaryColor;
    endColor: PrimaryColor;
  };
  systemNameTextColorGradient: { // NOVO CAMPO
    startColor: PrimaryColor;
    endColor: PrimaryColor;
  };
  logoUrl: string | null;
  mascotUrl: string | null;
  logoWidth: number;
  logoHeight: number;
  mascotWidth: number;
  mascotHeight: number;
  whatsappNumber: string;
  quoteTheme: QuoteThemeKey;
}

interface SettingsContextType {
  settings: Settings;
  dailyQuote: Quote;
  setSystemName: (name: string) => void;
  setLoginSubtitle: (subtitle: string) => void;
  setPrimaryColor: (color: PrimaryColor) => void;
  setLoginBackgroundGradient: (gradient: Settings['loginBackgroundGradient']) => void;
  setQuoteTextColorGradient: (gradient: Settings['quoteTextColorGradient']) => void;
  setSystemNameTextColorGradient: (gradient: Settings['systemNameTextColorGradient']) => void; // NOVA FUNÇÃO
  setLogoUrl: (url: string | null) => void;
  setMascotUrl: (url: string | null) => void;
  setLogoWidth: (width: number) => void;
  setLogoHeight: (height: number) => void;
  setMascotWidth: (width: number) => void;
  setMascotHeight: (height: number) => void;
  setWhatsappNumber: (number: string) => void;
  setQuoteTheme: (theme: QuoteThemeKey) => void;
  theme: string | undefined;
  setTheme: (theme: string) => void;
  availableColors: PrimaryColor[];
}

const availableColors: PrimaryColor[] = [
  { name: "Azul (Padrão)", hsl: "215 85% 45%" },
  { name: "Verde", hsl: "142 71% 45%" },
  { name: "Laranja", hsl: "25 95% 53%" },
  { name: "Rosa", hsl: "330 84% 54%" },
  { name: "Roxo", hsl: "262 84% 54%" },
  { name: "Cinza Claro", hsl: "210 40% 92%" },
  { name: "Cinza Escuro", hsl: "215 25% 15%" },
];

const defaultSettings: Settings = {
  systemName: "Sistema Corporativo",
  loginSubtitle: "Controle de Acesso Hierárquico",
  primaryColor: availableColors[0],
  loginBackgroundGradient: {
    startColor: availableColors[0], // Azul
    endColor: availableColors[4],   // Roxo
  },
  quoteTextColorGradient: {
    startColor: availableColors[0],
    endColor: availableColors[4],
  },
  systemNameTextColorGradient: { // PADRÃO: Azul para Roxo
    startColor: availableColors[0],
    endColor: availableColors[4],
  },
  logoUrl: "/logo.png",
  mascotUrl: null,
  logoWidth: 200,
  logoHeight: 100,
  mascotWidth: 96,
  mascotHeight: 96,
  whatsappNumber: "5511999998888",
  quoteTheme: "RELIGION",
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = "system_settings";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY);
      const parsedSettings = savedSettings ? JSON.parse(savedSettings) : {};
      
      // Lógica de migração/garantia de campos
      const { loginBackgroundColor, secondaryColor, accentColor, ...restSettings } = parsedSettings;
      
      let loginBackgroundGradient = defaultSettings.loginBackgroundGradient;
      if (loginBackgroundColor) {
        loginBackgroundGradient = {
          startColor: loginBackgroundColor,
          endColor: defaultSettings.primaryColor,
        };
      } else if (restSettings.loginBackgroundGradient) {
        loginBackgroundGradient = restSettings.loginBackgroundGradient;
      }
      
      const quoteTextColorGradient = restSettings.quoteTextColorGradient || defaultSettings.quoteTextColorGradient;
      const systemNameTextColorGradient = restSettings.systemNameTextColorGradient || defaultSettings.systemNameTextColorGradient;

      return { 
        ...defaultSettings, 
        ...restSettings,
        loginBackgroundGradient,
        quoteTextColorGradient,
        systemNameTextColorGradient, // Inicializa o novo campo
        whatsappNumber: restSettings.whatsappNumber || defaultSettings.whatsappNumber,
        quoteTheme: restSettings.quoteTheme || defaultSettings.quoteTheme,
      };
    } catch (error) {
      console.error("Failed to load settings from storage, using defaults.", error);
      return defaultSettings;
    }
  });
  
  const [dailyQuote, setDailyQuote] = useState<Quote>(() => getDailyQuote(settings.quoteTheme));

  // Atualiza a citação quando o tema muda ou periodicamente
  useEffect(() => {
    const updateQuote = () => {
      setDailyQuote(getDailyQuote(settings.quoteTheme));
    };
    
    updateQuote(); // Atualiza imediatamente ao carregar/mudar tema

    const interval = setInterval(updateQuote, 60 * 60 * 1000); // 1 hora

    return () => clearInterval(interval);
  }, [settings.quoteTheme]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    // Aplica as cores dinamicamente
    document.documentElement.style.setProperty("--primary", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--ring", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--secondary", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--accent", settings.primaryColor.hsl);
    
    // Aplica as cores do gradiente de fundo
    document.documentElement.style.setProperty("--gradient-start", settings.loginBackgroundGradient.startColor.hsl);
    document.documentElement.style.setProperty("--gradient-end", settings.loginBackgroundGradient.endColor.hsl);
    
    // Aplica as cores do gradiente do texto da citação
    document.documentElement.style.setProperty("--quote-text-start", settings.quoteTextColorGradient.startColor.hsl);
    document.documentElement.style.setProperty("--quote-text-end", settings.quoteTextColorGradient.endColor.hsl);
    
    // Aplica as cores do gradiente do nome do sistema
    document.documentElement.style.setProperty("--system-name-start", settings.systemNameTextColorGradient.startColor.hsl);
    document.documentElement.style.setProperty("--system-name-end", settings.systemNameTextColorGradient.endColor.hsl);
  }, [settings.primaryColor, settings.loginBackgroundGradient, settings.quoteTextColorGradient, settings.systemNameTextColorGradient]);

  const setSystemName = (name: string) => {
    setSettings(s => ({ ...s, systemName: name }));
  };

  const setLoginSubtitle = (subtitle: string) => {
    setSettings(s => ({ ...s, loginSubtitle: subtitle }));
  };

  const setPrimaryColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, primaryColor: color }));
  };
  
  const setLoginBackgroundGradient = (gradient: Settings['loginBackgroundGradient']) => {
    setSettings(s => ({ ...s, loginBackgroundGradient: gradient }));
  };
  
  const setQuoteTextColorGradient = (gradient: Settings['quoteTextColorGradient']) => {
    setSettings(s => ({ ...s, quoteTextColorGradient: gradient }));
  };
  
  const setSystemNameTextColorGradient = (gradient: Settings['systemNameTextColorGradient']) => {
    setSettings(s => ({ ...s, systemNameTextColorGradient: gradient }));
  };

  const setLogoUrl = (url: string | null) => {
    setSettings(s => ({ ...s, logoUrl: url }));
  };

  const setMascotUrl = (url: string | null) => {
    setSettings(s => ({ ...s, mascotUrl: url }));
  };

  const setLogoWidth = (width: number) => {
    setSettings(s => ({ ...s, logoWidth: width }));
  };

  const setLogoHeight = (height: number) => {
    setSettings(s => ({ ...s, logoHeight: height }));
  };

  const setMascotWidth = (width: number) => {
    setSettings(s => ({ ...s, mascotWidth: width }));
  };

  const setMascotHeight = (height: number) => {
    setSettings(s => ({ ...s, mascotHeight: height }));
  };
  
  const setWhatsappNumber = (number: string) => {
    setSettings(s => ({ ...s, whatsappNumber: number }));
  };
  
  const setQuoteTheme = (theme: QuoteThemeKey) => {
    setSettings(s => ({ ...s, quoteTheme: theme }));
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        dailyQuote,
        setSystemName,
        setLoginSubtitle,
        setPrimaryColor,
        setLoginBackgroundGradient,
        setQuoteTextColorGradient,
        setSystemNameTextColorGradient,
        setLogoUrl,
        setMascotUrl,
        setLogoWidth,
        setLogoHeight,
        setMascotWidth,
        setMascotHeight,
        setWhatsappNumber,
        setQuoteTheme,
        theme,
        setTheme,
        availableColors,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
}