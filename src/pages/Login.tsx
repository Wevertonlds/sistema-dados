import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { User as UserIcon, Lock, LogIn, MessageSquare, FileText } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { settings, dailyQuote } = useSettings();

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
  
  const whatsappLink = `https://wa.me/${settings.whatsappNumber}?text=Ol%C3%A1%2C%20preciso%20de%20suporte%20para%20acessar%20o%20sistema%20${settings.systemName}.`;

  return (
    <div className="container flex h-screen w-full flex-col lg:flex-row p-0 max-w-full">

      {/* LADO ESQUERDO (Branding/Motivacional) - Oculto em telas menores que 'lg' */}
      <div className="left-side hidden lg:flex flex-col justify-between bg-white relative flex-1 p-8 xl:p-12">
        
        <div className="absolute top-0 right-0 bottom-0 w-3/4 bg-primary/10 rounded-bl-[80px] xl:rounded-bl-[120px] [clip-path:ellipse(90%_100%_at_100%_50%)]"></div>

        <div className="flex flex-1 items-center justify-center relative z-10 p-4">
          <div className="text-center max-w-md">
            <h2 className="text-2xl xl:text-3xl font-extrabold mb-4 bg-quote-text-gradient bg-clip-text text-transparent">
              "{dailyQuote.quote}"
            </h2>
            <p className="text-base xl:text-lg text-foreground/70 italic">
              — {dailyQuote.author}
            </p>
          </div>
        </div>

        <div className="relative z-10 p-4 text-center">
          <h1 className="text-3xl xl:text-4xl font-bold tracking-wider bg-system-name-gradient bg-clip-text text-transparent">
            {settings.systemName.toUpperCase()}
          </h1>
          <p className="text-base font-light text-foreground/80 mt-2">
            {settings.loginSubtitle}
          </p>
        </div>
      </div>

      {/* LADO DIREITO (Login Form) */}
      <div className="right-side flex flex-col items-center justify-center flex-1 bg-login-gradient relative p-4 sm:p-6 md:p-8">
        
        <Card className="login-box w-full max-w-sm sm:max-w-md p-4 xs:p-6 sm:p-8 rounded-2xl shadow-2xl z-10">
          <form onSubmit={handleLogin}>
            <CardHeader className="p-0 mb-6 sm:mb-8 text-center">
              <div className="w-full flex justify-center mb-6">
                  {settings.logoUrl ? (
                      <img 
                          src={settings.logoUrl} 
                          alt="Logo do Sistema" 
                          className="object-contain"
                          style={{ 
                              width: `${settings.logoWidth}px`, 
                              height: `${settings.logoHeight}px` 
                          }}
                      />
                  ) : (
                      <p className="text-sm text-muted-foreground">Logo do Sistema</p>
                  )}
              </div>
              <CardTitle className="text-xl sm:text-2xl text-foreground mb-1">Bem-vindo de volta!</CardTitle>
              <CardDescription className="text-muted-foreground text-xs sm:text-sm">
                Entre com suas credenciais para acessar o sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 sm:space-y-6 p-0">
              
              <div className="input-group relative">
                <UserIcon className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full py-6 sm:py-7 pl-10 sm:pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                />
              </div>

              <div className="input-group relative">
                <Lock className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Senha"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full py-6 sm:py-7 pl-10 sm:pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                />
              </div>

              <Button type="submit" className="w-full py-6 sm:py-7 text-base sm:text-lg font-semibold rounded-xl shadow-lg shadow-primary/40 hover:shadow-primary/60 transition-all" disabled={isLoading}>
                {isLoading ? <><LogIn className="mr-2 h-5 w-5 animate-spin" /> ACESSANDO...</> : "ACESSAR O SISTEMA"}
              </Button>
            </CardContent>
            
            <CardFooter className="flex flex-col gap-2 pt-6 px-0">
                <div className="flex justify-between w-full text-xs">
                    <a 
                      href="/onboarding" 
                      className="text-primary hover:underline flex items-center gap-1"
                    >
                      <FileText className="w-3 h-3" />
                      Preencher Ficha de Admissão
                    </a>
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

        <div className="absolute bottom-4 text-white/80 text-xs text-center z-10 px-4">
          <div className="flex items-center justify-center gap-1 flex-wrap">
            {settings.systemName} © 2025 • Suporte 24h:
            {settings.whatsappNumber && (
                <a 
                    href={whatsappLink} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 text-white/80 hover:text-white transition-colors"
                    title="Suporte via WhatsApp"
                >
                    <MessageSquare className="w-4 h-4 text-green-400" />
                    {settings.whatsappNumber}
                </a>
            )}
            <span className="mx-1">|</span>
            <a 
                href="/onboarding" 
                className="flex items-center gap-1 text-white/80 hover:text-white transition-colors"
                title="Acesse RH"
            >
                <FileText className="w-4 h-4" />
                Acesse RH
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}