import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Palette, Check, Sun, Moon } from "lucide-react";
import { toast as sonnerToast } from "sonner";
import { ImageUpload } from "@/components/ImageUpload";
import { Slider } from "@/components/ui/slider";

export default function SystemSettings() {
  const { user } = useAuth();
  const { settings, setSystemName, setLoginSubtitle, setPrimaryColor, theme, setTheme, availableColors, setLogoUrl, setMascotUrl, setLogoWidth, setLogoHeight, setMascotWidth, setMascotHeight } = useSettings();

  const [name, setName] = useState(settings.systemName);
  const [subtitle, setSubtitle] = useState(settings.loginSubtitle);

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
    sonnerToast.success("Configurações salvas com sucesso!");
  };

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Dashboard
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Painel de Configurações do Sistema</CardTitle>
            <CardDescription>
              Personalize a aparência e o conteúdo do sistema para toda a organização.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Appearance Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Aparência</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Coluna 1: Tema e Cor */}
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
                    <div className="space-y-2">
                        <Label className="flex items-center gap-2"><Palette className="w-4 h-4" /> Cor Primária</Label>
                        <div className="flex flex-wrap gap-2">
                        {availableColors.map(color => (
                            <Button
                            key={color.name}
                            variant="outline"
                            className="h-10 w-10 p-0"
                            style={{ backgroundColor: `hsl(${color.hsl})` }}
                            onClick={() => setPrimaryColor(color)}
                            title={color.name}
                            >
                            {settings.primaryColor.name === color.name && <Check className="h-5 w-5 text-primary-foreground" />}
                            </Button>
                        ))}
                        </div>
                    </div>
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
            </div>

            <div className="pt-4">
              <Button onClick={handleSave}>Salvar Alterações</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}