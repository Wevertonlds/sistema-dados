import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings, PrimaryColor } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Palette, Check, Sun, Moon, MessageSquare, FileText, Image, Layout, RotateCw, Shield, Zap } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ImageUpload } from "@/components/ImageUpload";
import { Slider } from "@/components/ui/slider";
import { GradientSelector, GradientType } from "@/components/GradientSelector";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QUOTE_THEMES, QuoteThemeKey } from "@/lib/quotes";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ColorPicker } from "@/components/ColorPicker";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"; // IMPORTAÇÃO CORRIGIDA

// Componente auxiliar para seleção de cor única com pré-visualização e picker
const SingleColorConfig = ({ 
    label, 
    description, 
    currentColor, 
    onSelectColor, 
    cssVariable,
    resetColor 
}: { 
    label: string, 
    description: string, 
    currentColor: PrimaryColor, 
    onSelectColor: (color: PrimaryColor) => void,
    cssVariable: string,
    resetColor: PrimaryColor,
}) => {
    
    const handleReset = () => {
        onSelectColor(resetColor);
        sonnerToast.info(`Cor ${label} resetada para o padrão.`);
    };
    
    return (
        <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">{label}</Label>
                <Button variant="ghost" size="sm" onClick={handleReset} className="text-xs text-muted-foreground gap-1">
                    <RotateCw className="w-3 h-3" /> Resetar
                </Button>
            </div>
            <p className="text-sm text-muted-foreground">{description}</p>
            
            <div className="flex items-center gap-4">
                <div 
                    className="w-12 h-12 rounded-full border-2 shrink-0" 
                    style={{ backgroundColor: `hsl(${currentColor.hsl})` }}
                />
                <div className="flex-1">
                    <p className="text-sm font-medium">HSL: {currentColor.hsl}</p>
                    <p className="text-xs text-muted-foreground">Nome: {currentColor.name}</p>
                </div>
            </div>
            
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" className="w-full gap-2">
                        <Palette className="w-4 h-4" />
                        Abrir Seletor de Cores
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[300px] p-4">
                    <ColorPicker 
                        currentColor={currentColor} 
                        onColorChange={onSelectColor} 
                    />
                </PopoverContent>
            </Popover>
        </Card>
    );
};

export default function SystemSettings() {
  const { user } = useAuth();
  const { 
    settings, 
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
    setWhatsappNumber,
    setQuoteTheme,
    theme, 
    setTheme, 
    availableColors, 
    setLogoUrl, 
    setMascotUrl, 
    setLogoWidth, 
    setLogoHeight, 
    setMascotWidth, 
    setMascotHeight, 
  } = useSettings();

  const [name, setName] = useState(settings.systemName);
  const [subtitle, setSubtitle] = useState(settings.loginSubtitle);
  const [whatsapp, setWhatsapp] = useState(settings.whatsappNumber);
  const [quoteTheme, setLocalQuoteTheme] = useState<QuoteThemeKey>(settings.quoteTheme);

  if (user?.position !== 'CEO') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar esta página.
          </p>
          <Button asChild>
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const handleSave = () => {
    setSystemName(name);
    setLoginSubtitle(subtitle);
    setWhatsappNumber(whatsapp);
    setQuoteTheme(quoteTheme);
    sonnerToast.success("Configurações salvas com sucesso!");
  };
  
  // Cores padrão para reset
  const defaultPrimary = availableColors.find(c => c.name === "Azul (Padrão)") || availableColors[0];
  const defaultSecondary = availableColors.find(c => c.name === "Cinza Claro") || availableColors[6];
  const defaultAccent = availableColors.find(c => c.name === "Azul (Padrão)") || availableColors[0];
  const defaultSidebarBg = availableColors.find(c => c.name === "Cinza Escuro") || { name: "Cinza Escuro", hsl: "215 30% 20%" };
  const defaultSidebarFg = availableColors.find(c => c.name === "Branco") || { name: "Branco", hsl: "210 40% 98%" };
  const defaultSidebarPrimary = availableColors.find(c => c.name === "Azul (Padrão)") || availableColors[0];
  const defaultSidebarPrimaryFg = availableColors.find(c => c.name === "Branco") || { name: "Branco", hsl: "0 0% 100%" };


  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Painel de Configurações do Sistema</h1>
        <p className="text-muted-foreground">
          Personalize a aparência e o conteúdo do sistema para toda a organização.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Configurações Gerais</CardTitle>
          <CardDescription>
            Ajuste a identidade visual, cores e textos principais do sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="appearance">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="appearance" className="gap-2">
                <Layout className="w-4 h-4" /> Aparência
              </TabsTrigger>
              <TabsTrigger value="branding" className="gap-2">
                <Image className="w-4 h-4" /> Identidade Visual
              </TabsTrigger>
              <TabsTrigger value="content" className="gap-2">
                <FileText className="w-4 h-4" /> Conteúdo e Contato
              </TabsTrigger>
            </TabsList>
            
            {/* Aba de Aparência */}
            <TabsContent value="appearance" className="space-y-10">
              
              {/* --- GRUPO 1: IDENTIDADE VISUAL --- */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold flex items-center gap-2"><Palette className="w-5 h-5 text-primary" /> Cores e Gradientes Principais</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                        <Label>Tema</Label>
                        <div className="flex gap-2">
                        <Button variant={theme === 'light' ? 'default' : 'outline'} onClick={() => setTheme('light')} className="gap-2">
                            <Sun className="w-4 h-4" /> Claro
                        </Button>
                        <Button variant={theme === 'dark' ? 'default' : 'outline'} onClick={() => setTheme('dark')} className="gap-2">
                            <Moon className="w-4 h-4" /> Escuro
                        </Button>
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <SingleColorConfig 
                        label="Cor Primária" 
                        description="Usada para botões principais, links ativos e foco. Define a identidade visual."
                        currentColor={settings.primaryColor} 
                        onSelectColor={setPrimaryColor} 
                        cssVariable="--primary"
                        resetColor={defaultPrimary}
                    />
                    <SingleColorConfig 
                        label="Cor Secundária" 
                        description="Usada para fundos de elementos secundários, badges e estados de 'muted'."
                        currentColor={settings.secondaryColor} 
                        onSelectColor={setSecondaryColor} 
                        cssVariable="--secondary"
                        resetColor={defaultSecondary}
                    />
                    <SingleColorConfig 
                        label="Cor de Destaque (Accent)" 
                        description="Usada para elementos de destaque, como fundos de popovers ou alertas."
                        currentColor={settings.accentColor} 
                        onSelectColor={setAccentColor} 
                        cssVariable="--accent"
                        resetColor={defaultAccent}
                    />
                </div>
              </div>
              
              <Separator />
              
              {/* --- GRUPO 2: BARRA LATERAL --- */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold flex items-center gap-2"><Layout className="w-5 h-5 text-primary" /> Cores da Barra Lateral (Sidebar)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <SingleColorConfig 
                        label="Fundo da Sidebar" 
                        description="Cor de fundo principal da barra de navegação lateral."
                        currentColor={settings.sidebarBackgroundColor} 
                        onSelectColor={setSidebarBackgroundColor} 
                        cssVariable="--sidebar-background"
                        resetColor={defaultSidebarBg}
                    />
                    <SingleColorConfig 
                        label="Texto Normal" 
                        description="Cor do texto e ícones dos links inativos na barra lateral."
                        currentColor={settings.sidebarForegroundColor} 
                        onSelectColor={setSidebarForegroundColor} 
                        cssVariable="--sidebar-foreground"
                        resetColor={defaultSidebarFg}
                    />
                    <SingleColorConfig 
                        label="Fundo Ativo" 
                        description="Cor de fundo do link atualmente selecionado na barra lateral."
                        currentColor={settings.sidebarPrimaryColor} 
                        onSelectColor={setSidebarPrimaryColor} 
                        cssVariable="--sidebar-primary"
                        resetColor={defaultSidebarPrimary}
                    />
                    <SingleColorConfig 
                        label="Texto Ativo" 
                        description="Cor do texto e ícones do link atualmente selecionado."
                        currentColor={settings.sidebarPrimaryForegroundColor} 
                        onSelectColor={setSidebarPrimaryForegroundColor} 
                        cssVariable="--sidebar-primary-foreground"
                        resetColor={defaultSidebarPrimaryFg}
                    />
                </div>
              </div>
              
              <Separator />
              
              {/* --- GRUPO 3: GRADIENTES DA TELA DE LOGIN --- */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold flex items-center gap-2"><Zap className="w-5 h-5 text-primary" /> Gradientes da Tela de Login</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <GradientSelector 
                        label="Fundo do Login" 
                        colors={settings.loginBackgroundGradient} 
                        availableColors={availableColors} 
                        onGradientChange={setLoginBackgroundGradient} 
                        gradientType={settings.loginBackgroundGradientType}
                        onGradientTypeChange={setLoginBackgroundGradientType}
                        cssVariable="--login-gradient-css"
                    />
                    <GradientSelector 
                        label="Texto da Citação" 
                        colors={settings.quoteTextColorGradient} 
                        availableColors={availableColors} 
                        onGradientChange={setQuoteTextColorGradient} 
                        gradientType={settings.quoteTextColorGradientType}
                        onGradientTypeChange={setQuoteTextColorGradientType}
                        cssVariable="--quote-gradient-css"
                    />
                    <GradientSelector 
                        label="Nome do Sistema" 
                        colors={settings.systemNameTextColorGradient} 
                        availableColors={availableColors} 
                        onGradientChange={setSystemNameTextColorGradient} 
                        gradientType={settings.systemNameTextColorGradientType}
                        onGradientTypeChange={setSystemNameTextColorGradientType}
                        cssVariable="--system-name-gradient-css"
                    />
                    <GradientSelector 
                        label="Botão de Acesso" 
                        colors={settings.loginButtonGradient} 
                        availableColors={availableColors} 
                        onGradientChange={setLoginButtonGradient} 
                        gradientType={settings.loginButtonGradientType}
                        onGradientTypeChange={setLoginButtonGradientType}
                        cssVariable="--login-button-gradient-css"
                    />
                </div>
              </div>
            </TabsContent>
            
            {/* Aba de Identidade Visual */}
            <TabsContent value="branding" className="space-y-8">
                <div className="space-y-6">
                    <h3 className="text-lg font-semibold">Identidade Visual</h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                        <div className="space-y-4">
                            <h4 className="font-medium">Logo do Sistema</h4>
                            <ImageUpload label="Imagem da Logo" currentImageUrl={settings.logoUrl} onImageChange={setLogoUrl} />
                            <div className="space-y-2 pt-2"><Label>Largura ({settings.logoWidth}px)</Label><Slider value={[settings.logoWidth]} max={300} min={40} step={1} onValueChange={(v) => setLogoWidth(v[0])} /></div>
                            <div className="space-y-2"><Label>Altura ({settings.logoHeight}px)</Label><Slider value={[settings.logoHeight]} max={300} min={40} step={1} onValueChange={(v) => setLogoHeight(v[0])} /></div>
                        </div>
                        <div className="space-y-4">
                            <h4 className="font-medium">Mascote do Sistema</h4>
                            <ImageUpload label="Imagem do Mascote" currentImageUrl={settings.mascotUrl} onImageChange={setMascotUrl} />
                            <div className="space-y-2 pt-2"><Label>Largura ({settings.mascotWidth}px)</Label><Slider value={[settings.mascotWidth]} max={300} min={40} step={1} onValueChange={(v) => setMascotWidth(v[0])} /></div>
                            <div className="space-y-2"><Label>Altura ({settings.mascotHeight}px)</Label><Slider value={[settings.mascotHeight]} max={300} min={40} step={1} onValueChange={(v) => setMascotHeight(v[0])} /></div>
                        </div>
                    </div>
                </div>
            </TabsContent>

            {/* Aba de Conteúdo */}
            <TabsContent value="content" className="space-y-8">
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Textos do Sistema</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2"><Label htmlFor="systemName">Nome do Sistema</Label><Input id="systemName" value={name} onChange={(e) => setName(e.target.value)} /></div>
                  <div className="space-y-2"><Label htmlFor="loginSubtitle">Subtítulo da Tela de Login</Label><Input id="loginSubtitle" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} /></div>
                </div>
              </div>
              <Separator />
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Contato e Suporte</h3>
                <div className="space-y-2">
                  <Label htmlFor="whatsappNumber" className="flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Número de Suporte WhatsApp</Label>
                  <Input id="whatsappNumber" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="Ex: 5511999998888" />
                  <p className="text-xs text-muted-foreground">Use o formato internacional sem o sinal de '+'.</p>
                </div>
              </div>
              <Separator />
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Frase Motivacional</h3>
                <div className="space-y-2">
                  <Label htmlFor="quoteTheme">Tema das Frases</Label>
                  <Select value={quoteTheme} onValueChange={(v) => setLocalQuoteTheme(v as QuoteThemeKey)}>
                      <SelectTrigger id="quoteTheme" className="w-full md:w-1/2"><SelectValue placeholder="Selecione um tema" /></SelectTrigger>
                      <SelectContent>
                          {Object.entries(QUOTE_THEMES).map(([key, theme]) => (<SelectItem key={key} value={key}>{theme.name}</SelectItem>))}
                      </SelectContent>
                  </Select>
                  <p className="text-sm text-muted-foreground">O sistema exibe uma frase diferente do tema selecionado a cada dia.</p>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSave}>Salvar Alterações</Button>
        </CardFooter>
      </Card>
    </>
  );
}