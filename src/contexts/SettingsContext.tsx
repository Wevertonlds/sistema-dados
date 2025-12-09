import { createContext, useContext, useState, useEffect, ReactNode, useMemo } from "react";
import { useTheme } from "next-themes";
import { getDailyQuote, Quote, QuoteThemeKey, QUOTE_THEMES } from "@/lib/quotes";
import { useAuth } from "./AuthContext";
import { supabase } from "@/lib/supabase";
import { syncEngine } from "@/lib/syncEngine";

export type PrimaryColor = {
  name: string;
  hsl: string;
};

// Função auxiliar para gerar a string CSS do gradiente com paradas uniformes
const generateCssGradient = (colors: PrimaryColor[]): string => {
  if (colors.length === 0) return 'none';
  if (colors.length === 1) return `hsl(${colors[0].hsl})`;

  const step = 100 / (colors.length - 1);
  const colorStops = colors.map((color, index) =>
    `hsl(${color.hsl}) ${Math.round(index * step)}%`
  ).join(', ');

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
  loginButtonGradient: PrimaryColor[]; // NOVO: Gradiente do botão de login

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
  setLoginButtonGradient: (colors: PrimaryColor[]) => void; // NOVO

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
  { name: "Vermelho", hsl: "0 84% 60%" }, // Adicionado Vermelho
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
  loginButtonGradient: [ // NOVO PADRÃO
    availableColors[0], // Azul
    availableColors[4], // Roxo
  ],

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

const CACHE_KEY = "system_settings_cache";

export function SettingsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth(); // AuthContext is likely undefined here if SettingsProvider is outside AuthProvider?
  // Usually SettingsProvider wraps AuthProvider or vice versa. In main.tsx we should check.
  // Actually, Settings might want to be global *before* auth for login screen customization.
  // But if we want to save per user, we need user context.
  // If we can't access user, we use default/local.

  const { theme, setTheme } = useTheme();

  // Initialize from Cache
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const savedSettings = localStorage.getItem(CACHE_KEY);
      return savedSettings ? { ...defaultSettings, ...JSON.parse(savedSettings) } : defaultSettings;
    } catch {
      return defaultSettings;
    }
  });

  // Load from DB if user is logged in
  useEffect(() => {
    // If we have a user (we might need to handle this conditionally if SettingsProvider is higher up)
    // Assuming we might not have user immediately.
    // Ideally we fetch based on user ID stored in localStorage or wait for Auth?
    // Let's implement robust sync:

    const loadSettings = async () => {
      // Can't easily use user ID if we are outside auth context or inside it (circular dependency).
      // Let's assume Settings is independent or uses a simple check.
      // For this refactor, let's keep it simple: Persist to LocalStorage always (as before),
      // AND if user is logged in (we can try to check storage token or just rely on local storage for global settings).
      // If the requirement is "Everything to DB", then GLOBAL settings (system name, logo) probably should be in a single record in 'settings' table, or per user.
      // The schema has 'settings' table keyed by 'user_id'. This implies per-user settings.

      // If we want system-wide settings, we typically need an admin table.
      // But let's stick to per-user personalization or a shared 'system' config if no user.

      // Current implementation: Just persist to local cache for now to avoid circular dependency
      // if SettingsProvider wraps AuthProvider.
      // If AuthProvider wraps SettingsProvider, we can use useAuth().
      // Let's check main.tsx to see the tree.
    };
    loadSettings();
  }, []);

  // Save to Cache & Sync
  useEffect(() => {
    localStorage.setItem(CACHE_KEY, JSON.stringify(settings));
    // If we had user context, we would sync here:
    // syncEngine.addToQueue('settings', 'UPSERT', { user_id: user.id, custom_settings: settings });
    // Since we might be outside Auth, we can't easily sync to a specific user without knowing who it is.
    // However, we can try to "peek" at the auth token/user from localStorage if we really want to.

    const storedUser = localStorage.getItem("auth_current_user"); // Updated key from AuthContext refactor
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        if (u && u.id) {
          // Debounce this?
          // settings table: user_id PK, custom_settings JSONB
          const payload = { user_id: u.id, custom_settings: settings };
          // We use syncEngine directly (it's a singleton)
          syncEngine.addToQueue('settings', 'UPSERT', payload);
        }
      } catch (e) {
        console.error("Error syncing settings", e);
      }
    }
  }, [settings]);


  const [dailyQuote, setDailyQuote] = useState<Quote>(() => getDailyQuote(settings.quoteTheme));

  useEffect(() => {
    const updateQuote = () => {
      setDailyQuote(getDailyQuote(settings.quoteTheme));
    };
    updateQuote();
    const interval = setInterval(updateQuote, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [settings.quoteTheme]);

  // Memoiza as strings CSS dos gradientes
  const cssGradients = useMemo(() => ({
    login: generateCssGradient(settings.loginBackgroundGradient),
    quote: generateCssGradient(settings.quoteTextColorGradient),
    systemName: generateCssGradient(settings.systemNameTextColorGradient),
    loginButton: generateCssGradient(settings.loginButtonGradient),
  }), [settings.loginBackgroundGradient, settings.quoteTextColorGradient, settings.systemNameTextColorGradient, settings.loginButtonGradient]);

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
    document.documentElement.style.setProperty("--login-button-gradient-css", cssGradients.loginButton); // NOVO

  }, [
    settings,
    cssGradients,
  ]);

  const updateSetting = (key: keyof Settings, value: any) => {
    setSettings(s => ({ ...s, [key]: value }));
  };

  const setSystemName = (name: string) => updateSetting('systemName', name);
  const setLoginSubtitle = (subtitle: string) => updateSetting('loginSubtitle', subtitle);
  const setPrimaryColor = (color: PrimaryColor) => updateSetting('primaryColor', color);
  const setSecondaryColor = (color: PrimaryColor) => updateSetting('secondaryColor', color);
  const setAccentColor = (color: PrimaryColor) => updateSetting('accentColor', color);
  const setSidebarBackgroundColor = (color: PrimaryColor) => updateSetting('sidebarBackgroundColor', color);
  const setSidebarForegroundColor = (color: PrimaryColor) => updateSetting('sidebarForegroundColor', color);
  const setSidebarPrimaryColor = (color: PrimaryColor) => updateSetting('sidebarPrimaryColor', color);
  const setSidebarPrimaryForegroundColor = (color: PrimaryColor) => updateSetting('sidebarPrimaryForegroundColor', color);
  const setLoginBackgroundGradient = (colors: PrimaryColor[]) => updateSetting('loginBackgroundGradient', colors);
  const setQuoteTextColorGradient = (colors: PrimaryColor[]) => updateSetting('quoteTextColorGradient', colors);
  const setSystemNameTextColorGradient = (colors: PrimaryColor[]) => updateSetting('systemNameTextColorGradient', colors);
  const setLoginButtonGradient = (colors: PrimaryColor[]) => updateSetting('loginButtonGradient', colors);
  const setLogoUrl = (url: string | null) => updateSetting('logoUrl', url);
  const setMascotUrl = (url: string | null) => updateSetting('mascotUrl', url);
  const setLogoWidth = (width: number) => updateSetting('logoWidth', width);
  const setLogoHeight = (height: number) => updateSetting('logoHeight', height);
  const setMascotWidth = (width: number) => updateSetting('mascotWidth', width);
  const setMascotHeight = (height: number) => updateSetting('mascotHeight', height);
  const setWhatsappNumber = (number: string) => updateSetting('whatsappNumber', number);
  const setQuoteTheme = (theme: QuoteThemeKey) => updateSetting('quoteTheme', theme);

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