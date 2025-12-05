import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, FileText, CheckCircle, Clock, ArrowLeft, ArrowRight, Send, Key, LogIn, FileWarning, Contact, Briefcase, Banknote } from "lucide-react";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Position, MembershipStatus } from "@/types/auth";
import { toast as sonnerToast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

// --- Validação com Zod ---
const admissionSchema = z.object({
  // Etapa 1: Dados Pessoais
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  email: z.string().email("Email inválido."),
  cpf: z.string().min(11, "CPF inválido."),
  rg: z.string().min(5, "RG inválido."),
  birthDate: z.string().min(1, "Data de nascimento é obrigatória."),
  nationality: z.string().min(3, "Nacionalidade é obrigatória."),
  maritalStatus: z.string().min(1, "Estado civil é obrigatório."),
  
  // Etapa 2: Contato e Endereço
  phone: z.string().min(10, "Telefone inválido."),
  address: z.object({
    cep: z.string().min(8, "CEP inválido."),
    street: z.string().min(3, "Rua é obrigatória."),
    number: z.string().min(1, "Número é obrigatório."),
    complement: z.string().optional(),
    neighborhood: z.string().min(3, "Bairro é obrigatória."),
    city: z.string().min(3, "Cidade é obrigatória."),
    state: z.string().length(2, "UF deve ter 2 letras."),
  }),

  // Etapa 3: Dados Profissionais (Preenchidos pelo RH, mas mantidos no esquema para validação)
  position: z.string().min(1, "Cargo é obrigatório."),
  department: z.string().min(1, "Área/Departamento é obrigatório."),
  hireDate: z.string().min(1, "Data de admissão é obrigatória."),
  salary: z.coerce.number().positive("Salário deve ser um número positivo."),
  workload: z.string().min(1, "Carga horária é obrigatória."),
  storeIds: z.array(z.string()).min(1, "Selecione pelo menos uma loja."),

  // Etapa 4: Dados Bancários
  bankDetails: z.object({
    bank: z.string().min(3, "Banco é obrigatório."),
    agency: z.string().min(3, "Agência é obrigatória."),
    account: z.string().min(3, "Conta é obrigatória."),
  }),

  // Etapa 5: Documentos e Termos
  uploadedDocuments: z.array(z.any()).optional(),
  digitalSignature: z.string().min(5, "Assinatura digital é obrigatória."),
  lgpdAccepted: z.boolean().refine(val => val === true, {
    message: "Você deve aceitar o termo LGPD.",
  }),
});

type AdmissionFormValues = z.infer<typeof admissionSchema>;

const steps = [
    { id: "personal", title: "Dados Pessoais", icon: User },
    { id: "contact", title: "Contato e Endereço", icon: Contact },
    { id: "professional", title: "Dados Profissionais", icon: Briefcase },
    { id: "bank", title: "Dados Bancários", icon: Banknote },
    { id: "docs", title: "Documentos e Termos", icon: FileText },
];

const statusConfig: Record<MembershipStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  PENDENTE: { label: "Pendente", variant: "secondary", icon: Clock },
  APROVADO: { label: "Aprovado", variant: "default", icon: CheckCircle },
  REJEITADO: { label: "Rejeitado", variant: "destructive", icon: User },
  REVISAR_DOCUMENTOS: { label: "Revisar Docs", variant: "outline", icon: FileWarning },
};

// --- Componentes de Passo (Inclusos diretamente) ---

function Step1PersonalData({ control }: { control: UseFormReturn<AdmissionFormValues>["control"] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={control} name="fullName" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nome Completo</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="email" render={({ field }) => (
                <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl><Input type="email" {...field} disabled /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="cpf" render={({ field }) => (
                <FormItem>
                    <FormLabel>CPF</FormLabel>
                    <FormControl><Input placeholder="000.000.000-00" {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="rg" render={({ field }) => (
                <FormItem>
                    <FormLabel>RG</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="birthDate" render={({ field }) => (
                <FormItem>
                    <FormLabel>Data de Nascimento</FormLabel>
                    <FormControl><Input type="date" {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="nationality" render={({ field }) => (
                <FormItem>
                    <FormLabel>Nacionalidade</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="maritalStatus" render={({ field }) => (
                <FormItem>
                    <FormLabel>Estado Civil</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                            <SelectTrigger>
                                <SelectValue placeholder="Selecione o estado civil" />
                            </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                            <SelectItem value="SOLTEIRO">Solteiro(a)</SelectItem>
                            <SelectItem value="CASADO">Casado(a)</SelectItem>
                            <SelectItem value="DIVORCIADO">Divorciado(a)</SelectItem>
                            <SelectItem value="VIUVO">Viúvo(a)</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
            )} />
        </div>
    );
}

function Step2ContactAddress({ control }: { control: UseFormReturn<AdmissionFormValues>["control"] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={control} name="phone" render={({ field }) => (
                <FormItem className="md:col-span-2">
                    <FormLabel>Telefone</FormLabel>
                    <FormControl><Input placeholder="(00) 00000-0000" {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.cep" render={({ field }) => (
                <FormItem>
                    <FormLabel>CEP</FormLabel>
                    <FormControl><Input placeholder="00000-000" {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.street" render={({ field }) => (
                <FormItem>
                    <FormLabel>Rua</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.number" render={({ field }) => (
                <FormItem>
                    <FormLabel>Número</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.complement" render={({ field }) => (
                <FormItem>
                    <FormLabel>Complemento (Opcional)</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.neighborhood" render={({ field }) => (
                <FormItem>
                    <FormLabel>Bairro</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.city" render={({ field }) => (
                <FormItem>
                    <FormLabel>Cidade</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="address.state" render={({ field }) => (
                <FormItem>
                    <FormLabel>Estado (UF)</FormLabel>
                    <FormControl><Input maxLength={2} {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
        </div>
    );
}

function Step3ProfessionalData({ control, getValues }: { control: UseFormReturn<AdmissionFormValues>["control"], getValues: UseFormReturn<AdmissionFormValues>["getValues"] }) {
    const { stores } = useAuth();
    const selectedStoreIds = getValues('storeIds');

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={control} name="position" render={({ field }) => (
                <FormItem>
                    <FormLabel>Cargo</FormLabel>
                    <FormControl><Input {...field} disabled /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="department" render={({ field }) => (
                <FormItem>
                    <FormLabel>Departamento</FormLabel>
                    <FormControl><Input {...field} disabled /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="hireDate" render={({ field }) => (
                <FormItem>
                    <FormLabel>Data de Admissão</FormLabel>
                    <FormControl><Input type="date" {...field} disabled /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="salary" render={({ field }) => (
                <FormItem>
                    <FormLabel>Salário Base (R$)</FormLabel>
                    <FormControl><Input type="number" {...field} disabled /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="workload" render={({ field }) => (
                <FormItem>
                    <FormLabel>Carga Horária</FormLabel>
                    <FormControl><Input {...field} disabled /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="storeIds" render={() => (
                <FormItem>
                    <FormLabel>Loja(s) de Atuação</FormLabel>
                    <div className="space-y-2 pt-2">
                        {stores.map((store) => (
                            <div key={store.id} className="flex items-center space-x-2">
                                <Checkbox
                                    id={`store-${store.id}`}
                                    checked={selectedStoreIds.includes(store.id)}
                                    disabled // Desabilitado, pois é preenchido pelo RH
                                />
                                <Label htmlFor={`store-${store.id}`} className="text-sm font-medium">
                                    {store.name}
                                </Label>
                            </div>
                        ))}
                    </div>
                    <FormMessage />
                </FormItem>
            )} />
        </div>
    );
}

function Step4BankDetails({ control }: { control: UseFormReturn<AdmissionFormValues>["control"] }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField control={control} name="bankDetails.bank" render={({ field }) => (
                <FormItem>
                    <FormLabel>Banco</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="bankDetails.agency" render={({ field }) => (
                <FormItem>
                    <FormLabel>Agência</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
            <FormField control={control} name="bankDetails.account" render={({ field }) => (
                <FormItem className="md:col-span-2">
                    <FormLabel>Conta Corrente/Poupança</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
        </div>
    );
}

function Step5DocumentsTerms({ control }: { control: UseFormReturn<AdmissionFormValues>["control"] }) {
    return (
        <div className="space-y-6">
            <div className="space-y-4">
                <h4 className="font-semibold">Assinatura Digital</h4>
                <FormField control={control} name="digitalSignature" render={({ field }) => (
                    <FormItem>
                        <FormLabel>Digite seu nome completo para assinar digitalmente</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                    </FormItem>
                )} />
            </div>
            
            <div className="space-y-4 border-t pt-6">
                <h4 className="font-semibold">Termos e Condições (LGPD)</h4>
                <ScrollArea className="h-32 border p-4 rounded-md text-sm text-muted-foreground">
                    <p>Eu concordo que os dados fornecidos neste formulário serão tratados de acordo com a Lei Geral de Proteção de Dados (LGPD) para fins de registro e gestão de pessoal. Garanto que todas as informações são verdadeiras e completas.</p>
                </ScrollArea>
                <FormField control={control} name="lgpdAccepted" render={({ field }) => (
                    <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl>
                            <Checkbox
                                checked={field.value}
                                onCheckedChange={field.onChange}
                            />
                        </FormControl>
                        <div className="space-y-1 leading-none">
                            <FormLabel className="font-medium cursor-pointer">
                                Eu li e aceito os termos de tratamento de dados (LGPD).
                            </FormLabel>
                        </div>
                        <FormMessage />
                    </FormItem>
                )} />
            </div>
            
            <div className="space-y-4 border-t pt-6">
                <h4 className="font-semibold">Upload de Documentos (Opcional)</h4>
                <p className="text-sm text-muted-foreground">Esta seção é opcional. Você pode enviar documentos posteriormente ao RH.</p>
                {/* O campo uploadedDocuments é mantido no esquema, mas a UI de upload é simplificada/removida para manter o foco. */}
            </div>
        </div>
    );
}

// --- Componente Principal ---

export default function Onboarding() {
  const { allUsers, updateUser, validateAndUseInviteCode, markInviteCodeAsUsed, stores } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [codeInput, setCodeInput] = useState(searchParams.get('code') || "");
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState("personal"); // Estado do Tab
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Efeito para validar o código se ele vier na URL
  useEffect(() => {
    if (codeInput && !targetUser) {
        handleValidateCode(codeInput);
    }
  }, [codeInput]);

  const handleValidateCode = async (code: string) => {
    if (!code.trim()) return;
    setIsSearching(true);
    try {
        const userFound = await validateAndUseInviteCode(code.trim().toUpperCase());
        
        if (userFound) {
            setTargetUser(userFound);
            if (userFound.membershipStatus === 'REVISAR_DOCUMENTOS') {
                sonnerToast.warning("Revisão Solicitada!", { description: `Ficha de ${userFound.fullName} reaberta para correções.` });
            } else {
                sonnerToast.success("Código validado!", { description: `Ficha de admissão para ${userFound.fullName} carregada.` });
            }
        } else {
            setTargetUser(null);
        }
    } finally {
        setIsSearching(false);
    }
  };

  const defaultValues = useMemo(() => ({
    lgpdAccepted: targetUser?.lgpdAccepted || false,
    storeIds: targetUser?.storeIds || [],
    fullName: targetUser?.fullName || "",
    email: targetUser?.email || "",
    position: targetUser?.position || "VENDEDOR",
    cpf: targetUser?.cpf || "",
    rg: targetUser?.rg || "",
    birthDate: targetUser?.birthDate || "",
    nationality: targetUser?.nationality || "",
    maritalStatus: targetUser?.maritalStatus || "",
    phone: targetUser?.phone || "",
    address: {
        cep: targetUser?.address?.cep || "",
        street: targetUser?.address?.street || "",
        number: targetUser?.address?.number || "",
        complement: targetUser?.address?.complement || "",
        neighborhood: targetUser?.address?.neighborhood || "",
        city: targetUser?.address?.city || "",
        state: targetUser?.address?.state || "",
    },
    department: targetUser?.department || "",
    hireDate: targetUser?.hireDate || "",
    salary: targetUser?.salary || 0,
    workload: targetUser?.workload || "",
    bankDetails: {
        bank: targetUser?.bankDetails?.bank || "",
        agency: targetUser?.bankDetails?.agency || "",
        account: targetUser?.bankDetails?.account || "",
    },
    digitalSignature: targetUser?.digitalSignature || "",
  }), [targetUser]);

  const form = useForm<AdmissionFormValues>({
    resolver: zodResolver(admissionSchema),
    defaultValues: defaultValues,
    mode: "onChange",
  });
  
  const { isValid } = form.formState;

  // Resetar o formulário quando o usuário alvo muda
  useEffect(() => {
    if (targetUser) {
        form.reset(defaultValues);
    }
  }, [targetUser, form, defaultValues]);
  
  const onSubmit = async (data: AdmissionFormValues) => {
    if (!targetUser) return;
    setIsSubmitting(true);
    try {
      // 1. Atualiza o usuário com todos os dados da ficha E o novo status
      const newStatus: MembershipStatus = 'PENDENTE'; 
      
      await updateUser(targetUser.id, {
        ...data,
        position: data.position as Position,
        membershipStatus: newStatus,
      });
      
      // 2. Marca o código de convite como usado (se for o primeiro uso ou se for revisão)
      if (codeInput) {
          await markInviteCodeAsUsed(codeInput);
      }
      
      // 3. Atualiza o estado local para refletir a mudança de status
      setTargetUser(prev => prev ? { ...prev, membershipStatus: newStatus } : null);
      
      sonnerToast.success("Ficha enviada para análise!", {
        description: "Acompanhe o status nesta página.",
      });
    } catch (error: any) {
      sonnerToast.error("Erro ao enviar ficha", {
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderForm = (form: UseFormReturn<AdmissionFormValues>, activeTab: string, setActiveTab: (tab: string) => void, isSubmitting: boolean, isValid: boolean) => (
    <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 h-auto">
                    {steps.map(step => (
                        <TabsTrigger key={step.id} value={step.id} className="gap-1">
                            <step.icon className="w-4 h-4 sm:mr-2"/> 
                            <span className="hidden sm:inline">{step.title.split(' ')[0]}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>
                
                <div className="mt-4 min-h-[350px]">
                    <TabsContent value="personal"><Step1PersonalData control={form.control} /></TabsContent>
                    <TabsContent value="contact"><Step2ContactAddress control={form.control} /></TabsContent>
                    <TabsContent value="professional"><Step3ProfessionalData control={form.control} getValues={form.getValues} /></TabsContent>
                    <TabsContent value="bank"><Step4BankDetails control={form.control} /></TabsContent>
                    <TabsContent value="docs"><Step5DocumentsTerms control={form.control} /></TabsContent>
                </div>
            </Tabs>

            <div className="flex justify-end pt-4 border-t">
                <Button type="submit" disabled={isSubmitting || !isValid} className="gap-2">
                    {isSubmitting ? "Enviando..." : "Enviar Ficha"}
                    <Send className="w-4 h-4 ml-2" />
                </Button>
            </div>
        </form>
    </Form>
  );

  const renderStatus = () => {
    if (!targetUser) return null;
    const config = statusConfig[targetUser.membershipStatus || 'PENDENTE'];
    
    // Se o status for REVISAR_DOCUMENTOS, voltamos para a tela de código para que o usuário insira o novo código
    if (targetUser.membershipStatus === 'REVISAR_DOCUMENTOS') {
        return (
            <div className="text-center space-y-6 py-10">
                <FileWarning className="w-16 h-16 mx-auto text-warning" />
                <h2 className="text-2xl font-bold">Revisão Solicitada</h2>
                <Badge variant="warning" className="text-lg p-2">
                    REVISAR DOCUMENTOS
                </Badge>
                <p className="text-muted-foreground max-w-md mx-auto">
                    O RH solicitou uma revisão na sua ficha. Por favor, use o novo código de convite fornecido pelo recrutador para reabrir e corrigir os dados.
                </p>
                <Button onClick={() => {
                    setTargetUser(null);
                    setCodeInput("");
                    navigate('/onboarding', { replace: true }); // Limpa o código da URL
                }}>
                    <Key className="w-4 h-4 mr-2" /> Inserir Novo Código
                </Button>
            </div>
        );
    }

    return (
        <div className="text-center space-y-6 py-10">
            <config.icon className={`w-16 h-16 mx-auto ${config.variant === 'default' ? 'text-success' : config.variant === 'destructive' ? 'text-destructive' : 'text-primary'}`} />
            <h2 className="text-2xl font-bold">Status da Sua Ficha</h2>
            <Badge variant={config.variant} className="text-lg p-2">
                {config.label.toUpperCase()}
            </Badge>
            <p className="text-muted-foreground max-w-md mx-auto">
                {targetUser.membershipStatus === 'APROVADO' && "Parabéns! Sua ficha foi aprovada. O RH entrará em contato para os próximos passos."}
                {targetUser.membershipStatus === 'REJEITADO' && "Sua ficha foi rejeitada. Por favor, contate o RH para mais informações."}
                {targetUser.membershipStatus === 'PENDENTE' && "Sua ficha foi enviada e está em análise. Acompanhe o status aqui."}
            </p>
            <Button variant="outline" onClick={() => {
                setTargetUser(null);
                setCodeInput("");
                navigate('/onboarding', { replace: true }); // Limpa o código da URL
            }}>
                Voltar para o Início
            </Button>
        </div>
    );
  };

  const isFormActive = targetUser && (targetUser.membershipStatus === 'PENDENTE' || targetUser.membershipStatus === 'REVISAR_DOCUMENTOS');

  return (
    <div className="flex min-h-screen items-center justify-center bg-login-gradient p-4">
      <Card className="w-full max-w-4xl shadow-2xl">
        <CardHeader className="text-center">
          <div className="w-full flex justify-center mb-4">
            {settings.logoUrl ? (
                <img 
                    src={settings.logoUrl} 
                    alt="Logo do Sistema" 
                    className="object-contain"
                    style={{ width: `${settings.logoWidth}px`, height: `${settings.logoHeight}px` }}
                />
            ) : (
                <p className="text-sm text-muted-foreground">Logo do Sistema</p>
            )}
          </div>
          <CardTitle className="text-2xl">Onboarding de Novo Associado</CardTitle>
          <CardDescription>
            {targetUser ? `Preenchendo ficha para ${targetUser.fullName}` : "Use o código de convite fornecido pelo RH para iniciar o preenchimento da sua ficha."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!targetUser || targetUser.membershipStatus === 'REVISAR_DOCUMENTOS' ? (
            <div className="space-y-4">
              {targetUser && targetUser.membershipStatus === 'REVISAR_DOCUMENTOS' && renderStatus()}
              
              {/* Se não houver targetUser ou se o status for REVISAR_DOCUMENTOS, mostramos o input do código */}
              {(!targetUser || targetUser.membershipStatus === 'REVISAR_DOCUMENTOS') && (
                <>
                    <Label htmlFor="code-onboarding">Código de Convite</Label>
                    <div className="flex gap-2">
                        <Input
                        id="code-onboarding"
                        type="text"
                        placeholder="Digite o código (ex: A1B2C3)"
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                        className="flex-1 text-center font-mono tracking-widest"
                        maxLength={6}
                        disabled={isSearching}
                        />
                        <Button onClick={() => handleValidateCode(codeInput)} disabled={codeInput.length !== 6 || isSearching}>
                        {isSearching ? <Key className="w-4 h-4 mr-2 animate-spin" /> : <Key className="w-4 h-4 mr-2" />}
                        {isSearching ? "Validando..." : "Validar Código"}
                        </Button>
                    </div>
                </>
              )}
            </div>
          ) : (
            isFormActive ? (
                renderForm(form, activeTab, setActiveTab, isSubmitting, isValid)
            ) : (
                renderStatus()
            )
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2 pt-6">
            {isFormActive && (
                <p className="text-sm text-muted-foreground justify-center">
                    {/* Removendo a contagem de etapas, pois a navegação por abas é mais clara */}
                </p>
            )}
            <Button variant="link" asChild className="text-sm text-primary/80 hover:text-primary">
                <Link to="/">
                    <LogIn className="w-4 h-4 mr-2" /> Voltar para a tela de Login
                </Link>
            </Button>
        </CardFooter>
      </Card>
    </div>
  );
}