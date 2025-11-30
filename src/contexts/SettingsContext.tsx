import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { useTheme } from "next-themes";

type PrimaryColor = {
  name: string;
  hsl: string;
};

interface Settings {
  systemName: string;
  loginSubtitle: string;
  primaryColor: PrimaryColor;
}

interface SettingsContextType {
  settings: Settings;
  setSystemName: (name: string) => void;
  setLoginSubtitle: (subtitle: string) => void;
  setPrimaryColor: (color: PrimaryColor) => void;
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
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

const STORAGE_KEY = "system_settings";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const savedSettings = localStorage.getItem(STORAGE_KEY);
      return savedSettings ? JSON.parse(savedSettings) : defaultSettings;
    } catch (error) {
      return defaultSettings;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    document.documentElement.style.setProperty("--primary", settings.primaryColor.hsl);
    // You might need to adjust other related colors if they don't derive from --primary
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

  return (
    <SettingsContext.Provider
      value={{
        settings,
        setSystemName,
        setLoginSubtitle,
        setPrimaryColor,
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