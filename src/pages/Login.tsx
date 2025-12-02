import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { User as UserIcon, Lock, LogIn } from "lucide-react";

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

  // Placeholder para 'Esqueceu a senha?'
  const handleForgotPassword = (e: React.MouseEvent) => {
    e.preventDefault();
    alert("Funcionalidade de recuperação de senha em desenvolvimento. Por favor, contate o suporte de TI.");
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-primary relative p-4">
      
      <Card className="login-box w-full max-w-md p-8 md:p-12 rounded-2xl shadow-2xl z-10">
        <form onSubmit={handleLogin}>
          <CardHeader className="p-0 mb-8 text-center">
            {/* Logo da Empresa no topo do formulário */}
            <div className="w-full flex justify-center mb-6">
                {settings.logoUrl ? (
                    <img 
                        src={settings.logoUrl} 
                        alt="Logo do Sistema" 
                        className="object-contain"
                        // Aumentando o tamanho da logo para 100px de altura
                        style={{ height: '100px', width: 'auto' }}
                    />
                ) : (
                    <p className="text-sm text-muted-foreground">Logo do Sistema</p>
                )}
            </div>
            <CardTitle className="text-2xl text-foreground mb-1">Bem-vindo de volta!</CardTitle>
            <CardDescription className="text-muted-foreground text-sm">
              Entre com suas credenciais para acessar o sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 p-0">
            
            {/* Input Group Email */}
            <div className="input-group relative">
              <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
              <Input
                id="email"
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full py-7 pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
              />
            </div>

            {/* Input Group Password */}
            <div className="input-group relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
              <Input
                id="password"
                type="password"
                placeholder="Senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full py-7 pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
              />
            </div>

            <Button type="submit" className="w-full py-7 text-lg font-semibold rounded-xl shadow-lg shadow-primary/40 hover:shadow-primary/60 transition-all" disabled={isLoading}>
              {isLoading ? <><LogIn className="mr-2 h-5 w-5 animate-spin" /> ACESSANDO...</> : "ACESSAR O SISTEMA"}
            </Button>
          </CardContent>
          
          <CardFooter className="flex flex-col gap-2 pt-6 px-0">
              <div className="flex justify-end w-full text-xs">
                  <a 
                    href="#" 
                    onClick={handleForgotPassword} 
                    className="text-primary hover:underline"
                  >
                    Esqueceu a senha?
                  </a>
              </div>
          </CardFooter>
        </form>
      </Card>

      {/* Footer Right */}
      <div className="absolute bottom-4 text-white/80 text-xs text-center z-10">
        {settings.systemName} © 2025 • Suporte 24h: (11) 99999-8888
      </div>
    </div>
  );
}