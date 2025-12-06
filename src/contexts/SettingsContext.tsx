import { createContext, useContext, useState, useEffect, ReactNode, useMemo } from "react";
import { useTheme } from "next-themes";
import { getDailyQuote, Quote, QuoteThemeKey, QUOTE_THEMES } from "@/lib/quotes";
import { GradientType } from "@/components/GradientSelector"; // Importando o novo tipo

export type PrimaryColor = {
  name: string;
  hsl: string;
};

// Função auxiliar para gerar a string CSS do gradiente com paradas uniformes
const generateCssGradient = (colors: PrimaryColor[], type: GradientType): string => {
    if (colors.length === 0) return 'none';
    if (colors.length === 1) return `hsl(${colors[0].hsl})`;

    const step = 100 / (colors.length - 1);
    const colorStops = colors.map((color, index) => 
        `hsl(${color.hsl}) ${Math.round(index * step)}%`
    ).join(', ');

    if (type === 'radial') {
        return `radial-gradient(circle, ${colorStops})`;
    }
    return `linear-gradient(to right, ${colorStops})`;
};

interface Settings {
  systemName: string;
  loginSubtitle: string;
  
  // Cores Principais
  primaryColor: PrimaryColor;
  secondaryColor: PrimaryColor; 
  accentColor: PrimaryColor;     
  
  // Cores da Sidebar
  sidebarBackgroundColor: PrimaryColor; 
  sidebarForegroundColor: PrimaryColor; // Cor do texto normal da sidebar
  sidebarPrimaryColor: PrimaryColor;    
  sidebarPrimaryForegroundColor: PrimaryColor; // Cor do texto ativo da sidebar
  
  // Gradientes agora são arrays de PrimaryColor
  loginBackgroundGradient: PrimaryColor[];
  quoteTextColorGradient: PrimaryColor[];
  systemNameTextColorGradient: PrimaryColor[];
  loginButtonGradient: PrimaryColor[]; 
  
  // Tipos de Gradiente
  loginBackgroundGradientType: GradientType;
  quoteTextColorGradientType: GradientType;
  systemNameTextColorGradientType: GradientType;
  loginButtonGradientType: GradientType;
  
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
  
  // Funções de Cores Principais
  setPrimaryColor: (color: PrimaryColor) => void;
  setSecondaryColor: (color: PrimaryColor) => void; 
  setAccentColor: (color: PrimaryColor) => void;     
  
  // Funções de Cores da Sidebar
  setSidebarBackgroundColor: (color: PrimaryColor) => void; 
  setSidebarForegroundColor: (color: PrimaryColor) => void; 
  setSidebarPrimaryColor: (color: PrimaryColor) => void;    
  setSidebarPrimaryForegroundColor: (color: PrimaryColor) => void; 
  
  // Funções de Gradiente
  setLoginBackgroundGradient: (colors: PrimaryColor[]) => void;
  setQuoteTextColorGradient: (colors: PrimaryColor[]) => void;
  setSystemNameTextColorGradient: (colors: PrimaryColor[]) => void;
  setLoginButtonGradient: (colors: PrimaryColor[]) => void; 
  
  // Funções de Tipo de Gradiente
  setLoginBackgroundGradientType: (type: GradientType) => void;
  setQuoteTextColorGradientType: (type: GradientType) => void;
  setSystemNameTextColorGradientType: (type: GradientType) => void;
  setLoginButtonGradientType: (type: GradientType) => void;
  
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
  { name: "Vermelho", hsl: "0 84% 60%" }, 
  { name: "Cinza Claro", hsl: "210 40% 92%" },
  { name: "Cinza Escuro", hsl: "215 25% 15%" },
  { name: "Branco", hsl: "0 0% 100%" }, 
  { name: "Preto", hsl: "0 0% 0%" }, 
];

const defaultSettings: Settings = {
  systemName: "Sistema Corporativo",
  loginSubtitle: "Controle de Acesso Hierárquico",
  
  // Cores Principais Padrão
  primaryColor: availableColors[0], // Azul
  secondaryColor: availableColors[6], // Cinza Claro
  accentColor: availableColors[0], // Azul
  
  // Cores da Sidebar Padrão (Dark Blue/Gray)
  sidebarBackgroundColor: { name: "Cinza Escuro", hsl: "215 30% 20%" },
  sidebarForegroundColor: { name: "Branco", hsl: "210 40% 98%" }, 
  sidebarPrimaryColor: availableColors[0], // Azul (Fundo ativo)
  sidebarPrimaryForegroundColor: { name: "Branco", hsl: "0 0% 100%" }, 
  
  // Gradientes Padrão (usando array de 2 cores)
  loginBackgroundGradient: [
    availableColors[0], // Azul
    availableColors[4],   // Roxo
  ],
  quoteTextColorGradient: [
    availableColors[0],
    availableColors[4],
  ],
  systemNameTextColorGradient: [
    availableColors[0],
    availableColors[4],
  ],
  loginButtonGradient: [ 
    availableColors[0], // Azul
    availableColors[4], // Roxo
  ],
  
  // Tipos de Gradiente Padrão
  loginBackgroundGradientType: 'linear',
  quoteTextColorGradientType: 'linear',
  systemNameTextColorGradientType: 'linear',
  loginButtonGradientType: 'linear',
  
  logoUrl: "/logo.png",
  mascotUrl: null,
  logoWidth: 240,
  logoHeight: 80,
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
      const { loginBackgroundColor, loginBackgroundGradient, quoteTextColorGradient, systemNameTextColorGradient, loginButtonGradient, ...restSettings } = parsedSettings;
      
      // Migração de gradientes antigos (se eram objetos {startColor, endColor}) para o novo formato de array
      const migrateGradient = (oldValue: any, defaultValue: PrimaryColor[]): PrimaryColor[] => {
          if (Array.isArray(oldValue)) return oldValue;
          if (oldValue && oldValue.startColor && oldValue.endColor) {
              return [oldValue.startColor, oldValue.endColor];
          }
          return defaultValue;
      };

      const finalLoginBackgroundGradient = migrateGradient(loginBackgroundGradient, defaultSettings.loginBackgroundGradient);
      const finalQuoteTextColorGradient = migrateGradient(quoteTextColorGradient, defaultSettings.quoteTextColorGradient);
      const finalSystemNameTextColorGradient = migrateGradient(systemNameTextColorGradient, defaultSettings.systemNameTextColorGradient);
      const finalLoginButtonGradient = migrateGradient(loginButtonGradient, defaultSettings.loginButtonGradient); 

      return { 
        ...defaultSettings, 
        ...restSettings,
        secondaryColor: restSettings.secondaryColor || defaultSettings.secondaryColor,
        accentColor: restSettings.accentColor || defaultSettings.accentColor,
        sidebarBackgroundColor: restSettings.sidebarBackgroundColor || defaultSettings.sidebarBackgroundColor,
        sidebarForegroundColor: restSettings.sidebarForegroundColor || defaultSettings.sidebarForegroundColor, 
        sidebarPrimaryColor: restSettings.sidebarPrimaryColor || defaultSettings.sidebarPrimaryColor,
        sidebarPrimaryForegroundColor: restSettings.sidebarPrimaryForegroundColor || defaultSettings.sidebarPrimaryForegroundColor, 
        
        loginBackgroundGradient: finalLoginBackgroundGradient,
        quoteTextColorGradient: finalQuoteTextColorGradient,
        systemNameTextColorGradient: finalSystemNameTextColorGradient,
        loginButtonGradient: finalLoginButtonGradient, 
        
        // Novos campos de tipo de gradiente
        loginBackgroundGradientType: restSettings.loginBackgroundGradientType || defaultSettings.loginBackgroundGradientType,
        quoteTextColorGradientType: restSettings.quoteTextColorGradientType || defaultSettings.quoteTextColorGradientType,
        systemNameTextColorGradientType: restSettings.systemNameTextColorGradientType || defaultSettings.systemNameTextColorGradientType,
        loginButtonGradientType: restSettings.loginButtonGradientType || defaultSettings.loginButtonGradientType,
        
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

  // Memoiza as strings CSS dos gradientes
  const cssGradients = useMemo(() => ({
    login: generateCssGradient(settings.loginBackgroundGradient, settings.loginBackgroundGradientType),
    quote: generateCssGradient(settings.quoteTextColorGradient, settings.quoteTextColorGradientType),
    systemName: generateCssGradient(settings.systemNameTextColorGradient, settings.systemNameTextColorGradientType),
    loginButton: generateCssGradient(settings.loginButtonGradient, settings.loginButtonGradientType), 
  }), [
    settings.loginBackgroundGradient, settings.loginBackgroundGradientType,
    settings.quoteTextColorGradient, settings.quoteTextColorGradientType,
    settings.systemNameTextColorGradient, settings.systemNameTextColorGradientType,
    settings.loginButtonGradient, settings.loginButtonGradientType,
  ]);

  useEffect(() => {
    // Aplica as cores dinamicamente
    document.documentElement.style.setProperty("--primary", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--ring", settings.primaryColor.hsl);
    document.documentElement.style.setProperty("--secondary", settings.secondaryColor.hsl);
    document.documentElement.style.setProperty("--accent", settings.accentColor.hsl);
    
    // Aplica as cores da Sidebar
    document.documentElement.style.setProperty("--sidebar-background", settings.sidebarBackgroundColor.hsl);
    document.documentElement.style.setProperty("--sidebar-foreground", settings.sidebarForegroundColor.hsl); 
    document.documentElement.style.setProperty("--sidebar-primary", settings.sidebarPrimaryColor.hsl);
    document.documentElement.style.setProperty("--sidebar-primary-foreground", settings.sidebarPrimaryForegroundColor.hsl); 
    
    // Aplica as strings CSS dos gradientes
    document.documentElement.style.setProperty("--login-gradient-css", cssGradients.login);
    document.documentElement.style.setProperty("--quote-gradient-css", cssGradients.quote);
    document.documentElement.style.setProperty("--system-name-gradient-css", cssGradients.systemName);
    document.documentElement.style.setProperty("--login-button-gradient-css", cssGradients.loginButton); 
    
  }, [
    settings.primaryColor, 
    settings.secondaryColor, 
    settings.accentColor,
    settings.sidebarBackgroundColor,
    settings.sidebarForegroundColor,
    settings.sidebarPrimaryColor,
    settings.sidebarPrimaryForegroundColor,
    cssGradients.login, 
    cssGradients.quote, 
    cssGradients.systemName,
    cssGradients.loginButton, 
  ]);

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
  
  const setSidebarBackgroundColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, sidebarBackgroundColor: color }));
  };
  
  const setSidebarForegroundColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, sidebarForegroundColor: color }));
  };
  
  const setSidebarPrimaryColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, sidebarPrimaryColor: color }));
  };
  
  const setSidebarPrimaryForegroundColor = (color: PrimaryColor) => {
    setSettings(s => ({ ...s, sidebarPrimaryForegroundColor: color }));
  };
  
  const setLoginBackgroundGradient = (colors: PrimaryColor[]) => {
    setSettings(s => ({ ...s, loginBackgroundGradient: colors }));
  };
  
  const setQuoteTextColorGradient = (colors: PrimaryColor[]) => {
    setSettings(s => ({ ...s, quoteTextColorGradient: colors }));
  };
  
  const setSystemNameTextColorGradient = (colors: PrimaryColor[]) => {
    setSettings(s => ({ ...s, systemNameTextColorGradient: colors }));
  };
  
  const setLoginButtonGradient = (colors: PrimaryColor[]) => { 
    setSettings(s => ({ ...s, loginButtonGradient: colors }));
  };
  
  const setLoginBackgroundGradientType = (type: GradientType) => {
    setSettings(s => ({ ...s, loginBackgroundGradientType: type }));
  };
  
  const setQuoteTextColorGradientType = (type: GradientType) => {
    setSettings(s => ({ ...s, quoteTextColorGradientType: type }));
  };
  
  const setSystemNameTextColorGradientType = (type: GradientType) => {
    setSettings(s => ({ ...s, systemNameTextColorGradientType: type }));
  };
  
  const setLoginButtonGradientType = (type: GradientType) => {
    setSettings(s => ({ ...s, loginButtonGradientType: type }));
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
        setSecondaryColor,
        setAccentColor,
        setSidebarBackgroundColor,
        setSidebarForegroundColor,
        setSidebarPrimaryColor,
        setSidebarPrimaryForegroundColor,
        setLoginBackgroundGradient,
        setQuoteTextColorGradient,
        setSystemNameTextColorGradient,
        setLoginButtonGradient, 
        setLoginBackgroundGradientType,
        setQuoteTextColorGradientType,
        setSystemNameTextColorGradientType,
        setLoginButtonGradientType,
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