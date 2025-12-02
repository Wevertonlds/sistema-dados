import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Palette, Check, Sun, Moon } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ImageUpload } from "@/components/ImageUpload";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";

export default function SystemSettings() {
  const { user } = useAuth();
  const { 
    settings, 
    setSystemName, 
    setLoginSubtitle, 
    setPrimaryColor, 
    setSecondaryColor, // NOVO
    setAccentColor, // NOVO
    theme, 
    setTheme, 
    availableColors, 
    setLogoUrl, 
    setMascotUrl, 
    setLogoWidth, 
    setLogoHeight, 
    setMascotWidth, 
    setMascotHeight, 
    setQuoteText, 
    setQuoteAuthor 
  } = useSettings();

  const [name, setName] = useState(settings.systemName);
  const [subtitle, setSubtitle] = useState(settings.loginSubtitle);
  const [quoteText, setLocalQuoteText] = useState(settings.quoteText);
  const [quoteAuthor, setLocalQuoteAuthor] = useState(settings.quoteAuthor);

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
    setQuoteText(quoteText);
    setQuoteAuthor(quoteAuthor);
    sonnerToast.success("Configurações salvas com sucesso!");
  };

  const ColorSelector = ({ label, currentColor, onSelectColor }: { label: string, currentColor: typeof settings.primaryColor, onSelectColor: (color: typeof settings.primaryColor) => void }) => (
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
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Aparência</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Coluna 1: Tema e Cores */}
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
                  
                  <ColorSelector 
                    label="Cor Primária" 
                    currentColor={settings.primaryColor} 
                    onSelectColor={setPrimaryColor} 
                  />
                  
                  <ColorSelector 
                    label="Cor Secundária" 
                    currentColor={settings.secondaryColor} 
                    onSelectColor={setSecondaryColor} 
                  />
                  
                  <ColorSelector 
                    label="Cor de Destaque (Accent)" 
                    currentColor={settings.accentColor} 
                    onSelectColor={setAccentColor} 
                  />
              </div>
              
              {/* Coluna 2: Logo */}
              <div className="space-y-4">
                  <ImageUpload label="Logo do Sistema" currentImageUrl={settings.logoUrl} onImageChange={setLogoUrl} />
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

              {/* Coluna 3: Mascote */}
              <div className="space-y-4">
                  <ImageUpload label="Mascote do Sistema" currentImageUrl={settings.mascotUrl} onImageChange={setMascotUrl} />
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
            </div>
            
            <Separator className="my-6" />

            <h3 className="text-lg font-semibold">Frase Motivacional (Tela de Login)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2 md:col-span-2">
                    <Label htmlFor="quoteText">Frase Principal</Label>
                    <Textarea
                        id="quoteText"
                        value={quoteText}
                        onChange={(e) => setLocalQuoteText(e.target.value)}
                        placeholder="Digite a frase motivacional..."
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="quoteAuthor">Autor da Frase</Label>
                    <Input
                        id="quoteAuthor"
                        value={quoteAuthor}
                        onChange={(e) => setLocalQuoteAuthor(e.target.value)}
                        placeholder="Ex: Robert Collier"
                    />
                </div>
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