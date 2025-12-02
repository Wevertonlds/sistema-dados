import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { User as UserIcon, Lock, Mail, Briefcase, Store as StoreIcon, LogIn, Loader2, ArrowLeft } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { POSITIONS } from "@/lib/hierarchy";
import { Position } from "@/types/auth";

export default function Register() {
  const navigate = useNavigate();
  const { register, stores } = useAuth();
  const { settings } = useSettings();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [position, setPosition] = useState<Position | "">("");
  const [storeIds, setStoreIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [openStoreSelector, setOpenStoreSelector] = useState(false);

  const isFormValid = useMemo(() => {
    return fullName.length > 2 && email.includes('@') && password.length >= 6 && position !== "" && storeIds.length > 0;
  }, [fullName, email, password, position, storeIds]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || position === "") return;

    setIsLoading(true);
    try {
      await register(email, password, fullName, position as Position, storeIds);
      navigate("/");
    } catch (error) {
      console.error("Register error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStoreToggle = (storeId: string) => {
    setStoreIds(prev => 
      prev.includes(storeId)
        ? prev.filter(id => id !== storeId)
        : [...prev, storeId]
    );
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

      {/* LADO DIREITO (Register Form) */}
      <div className="right-side flex flex-col items-center justify-center flex-1 bg-primary relative p-4">
        
        <Card className="login-box w-full max-w-md p-8 md:p-12 rounded-2xl shadow-2xl z-10">
          <form onSubmit={handleRegister}>
            <CardHeader className="p-0 mb-8">
              <CardTitle className="text-2xl text-foreground mb-1">Criar Nova Conta</CardTitle>
              <CardDescription className="text-muted-foreground text-sm">
                Preencha seus dados para solicitar acesso ao sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-0">
              
              {/* Full Name */}
              <div className="input-group relative">
                <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                <Input
                  id="fullName"
                  type="text"
                  placeholder="Nome Completo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full py-7 pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                />
              </div>

              {/* Email */}
              <div className="input-group relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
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

              {/* Position */}
              <div className="input-group relative">
                <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                <Select value={position} onValueChange={(v) => setPosition(v as Position)}>
                    <SelectTrigger className="w-full py-7 pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all h-auto">
                        <SelectValue placeholder="Selecione seu Cargo" />
                    </SelectTrigger>
                    <SelectContent>
                        {POSITIONS.filter(p => p !== 'CEO').map((pos) => (
                            <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
              </div>

              {/* Stores */}
              <div className="input-group relative">
                <StoreIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary z-10" />
                <Popover open={openStoreSelector} onOpenChange={setOpenStoreSelector}>
                    <PopoverTrigger asChild>
                        <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={openStoreSelector}
                            className={cn("w-full py-7 pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all h-auto justify-between", storeIds.length === 0 && "text-muted-foreground")}
                        >
                            {storeIds.length > 0
                                ? `${storeIds.length} Loja(s) Selecionada(s)`
                                : "Selecione a(s) Loja(s)"}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                        <Command>
                            <CommandInput placeholder="Buscar loja..." />
                            <CommandList>
                                <CommandEmpty>Nenhuma loja encontrada.</CommandEmpty>
                                <CommandGroup>
                                    {stores.map((store) => (
                                        <CommandItem
                                            key={store.id}
                                            onSelect={() => handleStoreToggle(store.id)}
                                        >
                                            <Check
                                                className={cn(
                                                    "mr-2 h-4 w-4",
                                                    storeIds.includes(store.id) ? "opacity-100" : "opacity-0"
                                                )}
                                            />
                                            {store.name}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
              </div>

              {/* Password */}
              <div className="input-group relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primary" />
                <Input
                  id="password"
                  type="password"
                  placeholder="Senha (mínimo 6 caracteres)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full py-7 pl-12 pr-4 border-2 border-border rounded-xl text-base focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all"
                />
              </div>

              <Button type="submit" className="w-full py-7 text-lg font-semibold rounded-xl shadow-lg shadow-primary/40 hover:shadow-primary/60 transition-all" disabled={isLoading || !isFormValid}>
                {isLoading ? <><Loader2 className="mr-2 h-5 w-5 animate-spin" /> SOLICITANDO ACESSO...</> : "SOLICITAR ACESSO"}
              </Button>
            </CardContent>
            
            <CardFooter className="flex flex-col gap-2 pt-6 px-0">
                <div className="flex justify-center w-full text-xs">
                    <Link 
                      to="/" 
                      className="text-primary font-medium hover:underline flex items-center gap-1"
                    >
                      <ArrowLeft className="w-3 h-3" />
                      Já tem conta? Voltar para Login
                    </Link>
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