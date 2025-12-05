import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings, PrimaryColor } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Palette, Check, Sun, Moon, MessageSquare } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ImageUpload } from "@/components/ImageUpload";
import { Slider } from "@/components/ui/slider";
import { GradientSelector } from "@/components/GradientSelector";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QUOTE_THEMES, QuoteThemeKey } from "@/lib/quotes";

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
    setLoginButtonGradient, // NOVO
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

  const ColorSelector = ({ label, currentColor, onSelectColor }: { label: string, currentColor: PrimaryColor, onSelectColor: (color: PrimaryColor) => void }) => (
    <div className="space-y-2">
        <Label className="flex items-center gap-2"><Palette className="w-4 h-4" /> {label}</Label>
        <div className="flex flex-wrap gap-2">
        {availableColors.map(color => (
            <Button
            key={color.name}
            variant="outline"
            className="h-10 w-10 p-0"
            style={{ backgroundColor: `hsl(${color.hsl})` }}
            onClick={() => onSelectColor(color)}
            title={color.name}
            >
            {currentColor.name === color.name && <Check className="h-5 w-5 text-primary-foreground" />}
            </Button>
        ))}
        </div>
    </div>
  );
  
  const handleBackgroundGradientChange = (colors: PrimaryColor[]) => {
    setLoginBackgroundGradient(colors);
  };
  
  const handleQuoteTextGradientChange = (colors: PrimaryColor[]) => {
    setQuoteTextColorGradient(colors);
  };
  
  const handleSystemNameTextGradientChange = (colors: PrimaryColor[]) => {
    setSystemNameTextColorGradient(colors);
  };
  
  const handleLoginButtonGradientChange = (colors: PrimaryColor[]) => { // NOVO
    setLoginButtonGradient(colors);
  };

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
            Ajuste a identidade visual e os textos principais do sistema.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {/* Appearance Settings */}
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Aparência e Cores</h3>
            
            {/* LINHA 1: Tema e Cores Principais */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="space-y-4">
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
                <ColorSelector 
                    label="Cor Primária (Botões, Links)" 
                    currentColor={settings.primaryColor} 
                    onSelectColor={setPrimaryColor} 
                />
                <ColorSelector 
                    label="Cor Secundária (Fundos, Badges)" 
                    currentColor={settings.secondaryColor} 
                    onSelectColor={setSecondaryColor} 
                />
                <ColorSelector 
                    label="Cor de Destaque (Accent)" 
                    currentColor={settings.accentColor} 
                    onSelectColor={setAccentColor} 
                />
            </div>
            
            <Separator />
            
            {/* LINHA 2: Cores da Sidebar */}
            <div className="space-y-4">
                <h4 className="font-medium">Cores da Barra Lateral (Sidebar)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <ColorSelector 
                        label="Fundo da Sidebar" 
                        currentColor={settings.sidebarBackgroundColor} 
                        onSelectColor={setSidebarBackgroundColor} 
                    />
                    <ColorSelector 
                        label="Texto Normal da Sidebar" 
                        currentColor={settings.sidebarForegroundColor} 
                        onSelectColor={setSidebarForegroundColor} 
                    />
                    <ColorSelector 
                        label="Fundo Ativo da Sidebar" 
                        currentColor={settings.sidebarPrimaryColor} 
                        onSelectColor={setSidebarPrimaryColor} 
                    />
                    <ColorSelector 
                        label="Texto Ativo da Sidebar" 
                        currentColor={settings.sidebarPrimaryForegroundColor} 
                        onSelectColor={setSidebarPrimaryForegroundColor} 
                    />
                </div>
            </div>

            <Separator />

            {/* LINHA 3: Logo e Mascote (Lado a Lado) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Logo do Sistema */}
                <div className="space-y-4">
                    <h4 className="font-medium">Logo do Sistema</h4>
                    <ImageUpload label="Imagem da Logo" currentImageUrl={settings.logoUrl} onImageChange={setLogoUrl} />
                    <div className="space-y-4 pt-2">
                        <div className="space-y-2">
                            <Label>Largura da Logo ({settings.logoWidth}px)</Label>
                            <Slider value={[settings.logoWidth]} max={300} min={40} step={1} onValueChange={(value) => setLogoWidth(value[0])} />
                        </div>
                        <div className="space-y-2">
                            <Label>Altura da Logo ({settings.logoHeight}px)</Label>
                            <Slider value={[settings.logoHeight]} max={300} min={40} step={1} onValueChange={(value) => setLogoHeight(value[0])} />
                        </div>
                    </div>
                </div>
                
                {/* Mascote do Sistema */}
                <div className="space-y-4">
                    <h4 className="font-medium">Mascote do Sistema</h4>
                    <ImageUpload label="Imagem do Mascote" currentImageUrl={settings.mascotUrl} onImageChange={setMascotUrl} />
                    <div className="space-y-4 pt-2">
                        <div className="space-y-2">
                            <Label>Largura do Mascote ({settings.mascotWidth}px)</Label>
                            <Slider value={[settings.mascotWidth]} max={300} min={40} step={1} onValueChange={(value) => setMascotWidth(value[0])} />
                        </div>
                        <div className="space-y-2">
                            <Label>Altura do Mascote ({settings.mascotHeight}px)</Label>
                            <Slider value={[settings.mascotHeight]} max={300} min={40} step={1} onValueChange={(value) => setMascotHeight(value[0])} />
                        </div>
                    </div>
                </div>
            </div>

            <Separator />

            {/* LINHA 4: Gradientes (Horizontal) */}
            <div className="space-y-4">
                <h4 className="font-medium">Gradientes da Tela de Login</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <GradientSelector
                        label="Fundo do Login"
                        colors={settings.loginBackgroundGradient}
                        availableColors={availableColors}
                        onGradientChange={handleBackgroundGradientChange}
                    />
                    
                    <GradientSelector
                        label="Texto da Citação"
                        colors={settings.quoteTextColorGradient}
                        availableColors={availableColors}
                        onGradientChange={handleQuoteTextGradientChange}
                    />
                    
                    <GradientSelector
                        label="Nome do Sistema"
                        colors={settings.systemNameTextColorGradient}
                        availableColors={availableColors}
                        onGradientChange={handleSystemNameTextGradientChange}
                    />
                    
                    <GradientSelector
                        label="Botão de Acesso"
                        colors={settings.loginButtonGradient}
                        availableColors={availableColors}
                        onGradientChange={handleLoginButtonGradientChange}
                    />
                </div>
            </div>
          </div>

          <Separator />

          {/* Content Settings */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Conteúdo</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="systemName">Nome do Sistema</Label>
                <Input
                  id="systemName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Minha Empresa ERP"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="loginSubtitle">Subtítulo da Tela de Login</Label>
                <Input
                  id="loginSubtitle"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="Ex: Gestão Integrada de Processos"
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="whatsappNumber" className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" /> Número de Suporte WhatsApp (Formato: 5511999998888)
                </Label>
                <Input
                  id="whatsappNumber"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Ex: 5511999998888"
                />
                <p className="text-xs text-muted-foreground">Use o formato internacional sem o sinal de '+'.</p>
              </div>
            </div>
            
            <Separator className="my-6" />

            <h3 className="text-lg font-semibold">Frase Motivacional</h3>
            <div className="space-y-2">
                <Label htmlFor="quoteTheme">Tema das Frases</Label>
                <Select value={quoteTheme} onValueChange={(v) => setLocalQuoteTheme(v as QuoteThemeKey)}>
                    <SelectTrigger id="quoteTheme" className="w-full md:w-1/2">
                        <SelectValue placeholder="Selecione um tema" />
                    </SelectTrigger>
                    <SelectContent>
                        {Object.entries(QUOTE_THEMES).map(([key, theme]) => (
                            <SelectItem key={key} value={key}>
                                {theme.name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                    O sistema exibe uma frase diferente do tema selecionado a cada dia.
                </p>
            </div>
          </div>

          <div className="pt-4">
            <Button onClick={handleSave}>Salvar Alterações</Button>
          </div>
        </CardContent>
      </Card>
    </>
  );
}