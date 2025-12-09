import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings, PrimaryColor } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Palette, Check, Sun, Moon, MessageSquare, FileText, Image, Layout } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ImageUpload } from "@/components/ImageUpload";
import { Slider } from "@/components/ui/slider";
import { GradientSelector } from "@/components/GradientSelector";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QUOTE_THEMES, QuoteThemeKey } from "@/lib/quotes";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
            className="h-10 w-10 p-0 shrink-0" // Adicionado shrink-0 para evitar quebras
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
        <CardContent>
          <Tabs defaultValue="appearance">
            {/* CORREÇÃO AQUI: Usando flex-wrap para permitir que as abas quebrem em várias linhas em telas pequenas */}
            <TabsList className="flex flex-wrap w-full mb-6 h-auto justify-start">
              <TabsTrigger value="appearance" className="gap-2 flex-1 sm:flex-none">
                <Layout className="w-4 h-4" /> Aparência
              </TabsTrigger>
              <TabsTrigger value="branding" className="gap-2 flex-1 sm:flex-none">
                <Image className="w-4 h-4" /> Identidade Visual
              </TabsTrigger>
              <TabsTrigger value="content" className="gap-2 flex-1 sm:flex-none">
                <FileText className="w-4 h-4" /> Conteúdo e Contato
              </TabsTrigger>
            </TabsList>
            
            {/* Aba de Aparência */}
            <TabsContent value="appearance" className="space-y-8">
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Tema e Cores Globais</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
                    <ColorSelector label="Cor Primária" currentColor={settings.primaryColor} onSelectColor={setPrimaryColor} />
                    <ColorSelector label="Cor Secundária" currentColor={settings.secondaryColor} onSelectColor={setSecondaryColor} />
                    <ColorSelector label="Cor de Destaque" currentColor={settings.accentColor} onSelectColor={setAccentColor} />
                </div>
              </div>
              <Separator />
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Cores da Barra Lateral</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <ColorSelector label="Fundo" currentColor={settings.sidebarBackgroundColor} onSelectColor={setSidebarBackgroundColor} />
                    <ColorSelector label="Texto Normal" currentColor={settings.sidebarForegroundColor} onSelectColor={setSidebarForegroundColor} />
                    <ColorSelector label="Fundo Ativo" currentColor={settings.sidebarPrimaryColor} onSelectColor={setSidebarPrimaryColor} />
                    <ColorSelector label="Texto Ativo" currentColor={settings.sidebarPrimaryForegroundColor} onSelectColor={setSidebarPrimaryForegroundColor} />
                </div>
              </div>
              <Separator />
              <div className="space-y-6">
                <h3 className="text-lg font-semibold">Gradientes da Tela de Login</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <GradientSelector label="Fundo do Login" colors={settings.loginBackgroundGradient} availableColors={availableColors} onGradientChange={setLoginBackgroundGradient} />
                    <GradientSelector label="Texto da Citação" colors={settings.quoteTextColorGradient} availableColors={availableColors} onGradientChange={setQuoteTextColorGradient} />
                    <GradientSelector label="Nome do Sistema" colors={settings.systemNameTextColorGradient} availableColors={availableColors} onGradientChange={setSystemNameTextColorGradient} />
                    <GradientSelector label="Botão de Acesso" colors={settings.loginButtonGradient} availableColors={availableColors} onGradientChange={setLoginButtonGradient} />
                </div>
              </div>
            </TabsContent>
            
            {/* Aba de Identidade Visual (NOVA) */}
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