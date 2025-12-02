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
  
  // Componente SVG para o logo central (adaptado do exemplo)
  const LogoSvg = () => (
    <svg className="w-48 h-48 md:w-64 md:h-64" viewBox="0 0 200 200">
      <rect x="90" y="30" width="20" height="140" rx="10" fill="currentColor" className="text-primary"/>
      <rect x="30" y="90" width="140" height="20" rx="10" fill="currentColor" className="text-primary"/>
      <circle cx="100" cy="100" r="48" fill="none" stroke="currentColor" strokeWidth="14" className="text-primary"/>
      <circle cx="100" cy="100" r="28" fill="none" stroke="white" strokeWidth="7"/>
    </svg>
  );

  return (
    <div className="container flex h-screen w-full flex-col md:flex-row">

      {/* LADO ESQUERDO (Branding) */}
      <div className="left-side flex flex-col justify-between bg-white relative flex-1 p-8 md:p-0">
        
        {/* Wave/Background effect (usando classes Tailwind para aproximação da forma) */}
        <div className="hidden md:block absolute top-0 right-0 bottom-0 w-3/4 bg-primary/10 rounded-bl-[60%] [clip-path:ellipse(80%_100%_at_100%_50%)]"></div>

        {/* Logo Center */}
        <div className="flex flex-1 items-center justify-center relative z-10">
          {settings.logoUrl ? (
            <img 
              src={settings.logoUrl} 
              alt="Logo do Sistema" 
              className="object-contain"
              style={{ height: `${settings.logoHeight}px`, width: `${settings.logoWidth}px` }}
            />
          ) : (
            <LogoSvg />
          )}
        </div>

        {/* Footer Left (System Name/Subtitle) */}
        <div className="relative z-10 p-4 text-center md:p-8">
          <h1 className="text-4xl font-bold tracking-wider text-primary lg:text-5xl">
            {settings.systemName.toUpperCase()}
          </h1>
          <p className="text-lg font-light text-foreground/80 mt-2">
            {settings.loginSubtitle}
          </p>
        </div>
      </div>

      {/* LADO DIREITO (Login Form) */}
      <div className="right-side flex flex-col items-center justify-center flex-1 bg-primary relative p-4">
        
        <Card className="login-box w-full max-w-md p-8 md:p-12 rounded-2xl shadow-2xl z-10">
          <form onSubmit={handleLogin}>
            <CardHeader className="p-0 mb-8">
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
                  // Estilos customizados para replicar o look do exemplo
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
                  // Estilos customizados para replicar o look do exemplo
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
                
                {/* Logo da Empresa abaixo do link de recuperação */}
                <div className="mt-4 w-full flex justify-center">
                    {settings.logoUrl ? (
                        <img 
                            src={settings.logoUrl} 
                            alt="Logo da Empresa" 
                            className="object-contain"
                            style={{ height: '60px', width: 'auto' }}
                        />
                    ) : (
                        <p className="text-sm text-muted-foreground">Logo da Empresa</p>
                    )}
                </div>
            </CardFooter>
          </form>
        </Card>

        {/* Footer Right */}
        <div className="absolute bottom-4 text-white/80 text-xs text-center z-10">
          {settings.systemName} © 2025 • Suporte 24h: (11) 99999-8888
        </div>
      </div>
    </div>
  );
}