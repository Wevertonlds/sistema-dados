import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useTheme } from "next-themes";

type PrimaryColor = {
  name: string;
  hsl: string;
};

interface Settings {
  systemName: string;
  loginSubtitle: string;
  primaryColor: PrimaryColor;
  logoUrl: string | null;
  mascotUrl: string | null;
  logoWidth: number;
  logoHeight: number;
  mascotWidth: number;
  mascotHeight: number;
  quoteText: string; // NOVO CAMPO
  quoteAuthor: string; // NOVO CAMPO
}

interface SettingsContextType {
  settings: Settings;
  setSystemName: (name: string) => void;
  setLoginSubtitle: (subtitle: string) => void;
  setPrimaryColor: (color: PrimaryColor) => void;
  setLogoUrl: (url: string | null) => void;
  setMascotUrl: (url: string | null) => void;
  setLogoWidth: (width: number) => void;
  setLogoHeight: (height: number) => void;
  setMascotWidth: (width: number) => void;
  setMascotHeight: (height: number) => void;
  setQuoteText: (text: string) => void; // NOVA FUNÇÃO
  setQuoteAuthor: (author: string) => void; // NOVA FUNÇÃO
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
];

const defaultSettings: Settings = {
  systemName: "Sistema Corporativo",
  loginSubtitle: "Controle de Acesso Hierárquico",
  primaryColor: availableColors[0],
  logoUrl: "/logo.png",
  mascotUrl: null,
  logoWidth: 200,
  logoHeight: 100,
  mascotWidth: 96,
  mascotHeight: 96,
  quoteText: "O sucesso é a soma de pequenos esforços repetidos dia após dia.", // VALOR PADRÃO
  quoteAuthor: "Robert Collier", // VALOR PADRÃO
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = "system_settings";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY);
      const parsedSettings = savedSettings ? JSON.parse(savedSettings) : {};
      // Merge saved settings with defaults to ensure all keys are present
      return { ...defaultSettings, ...parsedSettings };
    } catch (error) {
      return defaultSettings;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    document.documentElement.style.setProperty("--primary", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--ring", settings.primaryColor.hsl);
  }, [settings.primaryColor]);

  const setSystemName = (name: string) => {
    setSettings(s => ({ ...s, systemName: name }));
  };

  const setLoginSubtitle = (subtitle: string) => {
    setSettings(s => ({ ...s, loginSubtitle: subtitle }));
  };

  const setPrimaryColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, primaryColor: color }));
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
  
  const setQuoteText = (text: string) => {
    setSettings(s => ({ ...s, quoteText: text }));
  };

  const setQuoteAuthor = (author: string) => {
    setSettings(s => ({ ...s, quoteAuthor: author }));
  };

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setSystemName,
        setLoginSubtitle,
        setPrimaryColor,
        setLogoUrl,
        setMascotUrl,
        setLogoWidth,
        setLogoHeight,
        setMascotWidth,
        setMascotHeight,
        setQuoteText,
        setQuoteAuthor,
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