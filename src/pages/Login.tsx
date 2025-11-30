import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Position } from "@/types/auth";
import { POSITIONS } from "@/lib/hierarchy";
import { Building2, ShieldCheck, Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export default function Login() {
  const navigate = useNavigate();
  const { login, register, stores } = useAuth();
  const { settings } = useSettings();

  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  const [registerEmail, setRegisterEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerName, setRegisterName] = useState("");
  const [registerPosition, setRegisterPosition] = useState<Position | "">("");
  const [registerStoreIds, setRegisterStoreIds] = useState<string[]>([]);
  const [openStoreSelector, setOpenStoreSelector] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (registerPosition === "CEO") {
      setRegisterStoreIds(stores.map(store => store.id));
    }
  }, [registerPosition, stores]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await login(loginEmail, loginPassword);
      navigate("/dashboard");
    } catch (error) {
      console.error("Login error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!registerPosition || registerStoreIds.length === 0) return;

    setIsLoading(true);
    try {
      await register(registerEmail, registerPassword, registerName, registerPosition, registerStoreIds);
      setRegisterEmail("");
      setRegisterPassword("");
      setRegisterName("");
      setRegisterPosition("");
      setRegisterStoreIds([]);
    } catch (error) {
      console.error("Register error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-background to-accent/5 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div
            className="inline-flex items-center justify-center bg-primary/10 rounded-2xl mb-4 shadow-lg p-2 transition-all"
            style={{ width: `${settings.logoWidth}px`, height: `${settings.logoHeight}px` }}
          >
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo do Sistema" className="max-w-full max-h-full object-contain" />
            ) : (
              <Building2 className="w-1/2 h-1/2 text-primary" />
            )}
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">
            {settings.systemName}
          </h1>
          <p className="text-muted-foreground flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            {settings.loginSubtitle}
          </p>
        </div>

        <Card className="shadow-xl border-border/50">
          <Tabs defaultValue="login" className="w-full">
            <CardHeader>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="register">Cadastro</TabsTrigger>
              </TabsList>
            </CardHeader>

            <TabsContent value="login">
              <form onSubmit={handleLogin}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Senha</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  </div>
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                  <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading ? "Entrando..." : "Entrar"}
                  </Button>
                  <p className="text-sm text-muted-foreground text-center">
                    Primeiro acesso? Cadastre-se e solicite permissões
                  </p>
                </CardFooter>
              </form>
            </TabsContent>

            <TabsContent value="register">
              <form onSubmit={handleRegister}>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Nome Completo</Label>
                    <Input
                      id="register-name"
                      type="text"
                      placeholder="João Silva"
                      value={registerName}
                      onChange={(e) => setRegisterName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="seu@email.com"
                      value={registerEmail}
                      onChange={(e) => setRegisterEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-password">Senha</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="••••••••"
                      value={registerPassword}
                      onChange={(e) => setRegisterPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="register-position">Cargo</Label>
                    <Select
                      value={registerPosition}
                      onValueChange={(value) => setRegisterPosition(value as Position)}
                      required
                    >
                      <SelectTrigger id="register-position">
                        <SelectValue placeholder="Selecione seu cargo" />
                      </SelectTrigger>
                      <SelectContent>
                        {POSITIONS.map((position) => (
                          <SelectItem key={position} value={position}>
                            {position}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Loja(s)</Label>
                    <Popover open={openStoreSelector} onOpenChange={setOpenStoreSelector}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={openStoreSelector}
                          className="w-full justify-between h-auto"
                          disabled={registerPosition === "CEO"}
                        >
                          <div className="flex gap-1 flex-wrap">
                            {registerPosition === "CEO" ? (
                              <Badge variant="default">Todas as Lojas (Automático)</Badge>
                            ) : registerStoreIds.length > 0 ? (
                              registerStoreIds.map(storeId => (
                                <Badge variant="secondary" key={storeId}>
                                  {stores.find(s => s.id === storeId)?.name}
                                </Badge>
                              ))
                            ) : (
                              "Selecione a(s) loja(s)"
                            )}
                          </div>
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
                                  onSelect={() => {
                                    setRegisterStoreIds(prev => 
                                      prev.includes(store.id)
                                        ? prev.filter(id => id !== store.id)
                                        : [...prev, store.id]
                                    );
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      registerStoreIds.includes(store.id) ? "opacity-100" : "opacity-0"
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
                </CardContent>
                <CardFooter className="flex flex-col gap-4">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isLoading || !registerPosition || registerStoreIds.length === 0}
                  >
                    {isLoading ? "Cadastrando..." : "Cadastrar"}
                  </Button>
                  <p className="text-sm text-muted-foreground text-center">
                    Após o cadastro, faça login para solicitar acesso
                  </p>
                </CardFooter>
              </form>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </div>
  );
}