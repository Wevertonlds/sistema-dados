import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useTheme } from "next-themes";
import { getDailyQuote, Quote } from "@/lib/bible-quotes";

type PrimaryColor = {
  name: string;
  hsl: string;
};

interface Settings {
  systemName: string;
  loginSubtitle: string;
  primaryColor: PrimaryColor;
  secondaryColor: PrimaryColor;
  accentColor: PrimaryColor;
  loginBackgroundColor: PrimaryColor; // NOVO
  logoUrl: string | null;
  mascotUrl: string | null;
  logoWidth: number;
  logoHeight: number;
  mascotWidth: number;
  mascotHeight: number;
}

interface SettingsContextType {
  settings: Settings;
  dailyQuote: Quote;
  setSystemName: (name: string) => void;
  setLoginSubtitle: (subtitle: string) => void;
  setPrimaryColor: (color: PrimaryColor) => void;
  setSecondaryColor: (color: PrimaryColor) => void;
  setAccentColor: (color: PrimaryColor) => void;
  setLoginBackgroundColor: (color: PrimaryColor) => void; // NOVA FUNÇÃO
  setLogoUrl: (url: string | null) => void;
  setMascotUrl: (url: string | null) => void;
  setLogoWidth: (width: number) => void;
  setLogoHeight: (height: number) => void;
  setMascotWidth: (width: number) => void;
  setMascotHeight: (height: number) => void;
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
  secondaryColor: availableColors[5],
  accentColor: availableColors[0],
  loginBackgroundColor: availableColors[0], // Padrão: Azul
  logoUrl: "/logo.png",
  mascotUrl: null,
  logoWidth: 200,
  logoHeight: 100,
  mascotWidth: 96,
  mascotHeight: 96,
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = "system_settings";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY);
      const parsedSettings = savedSettings ? JSON.parse(savedSettings) : {};
      const { quoteText, quoteAuthor, ...restSettings } = parsedSettings;
      return { ...defaultSettings, ...restSettings };
    } catch (error) {
      return defaultSettings;
    }
  });
  
  const [dailyQuote, setDailyQuote] = useState<Quote>(getDailyQuote);

  useEffect(() => {
    const interval = setInterval(() => {
      setDailyQuote(getDailyQuote());
    }, 60 * 60 * 1000); // 1 hora

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    // Aplica as cores dinamicamente
    document.documentElement.style.setProperty("--primary", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--ring", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--secondary", settings.secondaryColor.hsl);
    document.documentElement.style.setProperty("--accent", settings.accentColor.hsl);
    document.documentElement.style.setProperty("--login-background", settings.loginBackgroundColor.hsl); // NOVO
  }, [settings.primaryColor, settings.secondaryColor, settings.accentColor, settings.loginBackgroundColor]);

  const setSystemName = (name: string) => {
    setSettings(s => ({ ...s, systemName: name }));
  };

  const setLoginSubtitle = (subtitle: string) => {
    setSettings(s => ({ ...s, loginSubtitle: subtitle }));
  };

  const setPrimaryColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, primaryColor: color }));
  };
  
  const setSecondaryColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, secondaryColor: color }));
  };
  
  const setAccentColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, accentColor: color }));
  };
  
  const setLoginBackgroundColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, loginBackgroundColor: color }));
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

  return (
    <SettingsContext.Provider
      value={{
        settings,
        dailyQuote,
        setSystemName,
        setLoginSubtitle,
        setPrimaryColor,
        setSecondaryColor,
        setAccentColor,
        setLoginBackgroundColor,
        setLogoUrl,
        setMascotUrl,
        setLogoWidth,
        setLogoHeight,
        setMascotWidth,
        setMascotHeight,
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