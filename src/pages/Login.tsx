import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Building2, ShieldCheck } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { settings } = useSettings();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (error) {
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Função placeholder para 'Esqueceu a senha?'
  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    alert("Funcionalidade de recuperação de senha em desenvolvimento. Por favor, contate o suporte de TI.");
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
      <div className="w-full max-w-sm">
        {/* Card de Login */}
        <Card className="shadow-2xl border-border/50 transition-all duration-300 hover:scale-[1.01] hover:shadow-primary/20 mb-8">
          <form onSubmit={handleLogin}>
            <CardHeader className="pb-4">
              <div className="flex justify-center items-center mb-4">
                {settings.logoUrl ? (
                  <img 
                    src={settings.logoUrl} 
                    alt="Logo do Sistema" 
                    className="object-contain"
                    style={{ height: `${settings.logoHeight}px` }}
                  />
                ) : (
                  <Building2 className="w-12 h-12 text-primary" />
                )}
              </div>
              <CardTitle className="text-2xl text-center">Acesso ao Sistema</CardTitle>
              <CardDescription className="text-center">
                Utilize as credenciais fornecidas pelo departamento de RH.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 pt-0">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>
              <a 
                href="#" 
                onClick={handleForgotPassword} 
                className="text-sm text-primary hover:underline self-end"
              >
                Esqueceu a senha?
              </a>
            </CardFooter>
          </form>
        </Card>

        {/* Títulos */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {settings.systemName}
          </h1>
          <p className="text-muted-foreground flex items-center justify-center gap-1 text-sm">
            <ShieldCheck className="w-4 h-4" />
            {settings.loginSubtitle}
          </p>
        </div>
      </div>
      
      {/* Rodapé Horizontal */}
      <footer className="fixed bottom-0 left-0 right-0 bg-background/90 backdrop-blur-sm border-t p-3 text-center">
        <p className="text-xs text-muted-foreground">
          Em caso de problemas, contate o suporte de TI.
        </p>
      </footer>
    </div>
  );
}