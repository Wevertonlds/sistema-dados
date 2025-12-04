import { useState, useMemo, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSettings } from "@/contexts/SettingsContext";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, FileText, CheckCircle, Clock, ArrowLeft, ArrowRight, Send, Key, LogIn, FileWarning, Contact, Briefcase, Banknote } from "lucide-react";
import { Form } from "@/components/ui/form";
import { useForm, UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Step1PersonalData } from "@/components/admission-form/Step1PersonalData";
import { Step2ContactAddress } from "@/components/admission-form/Step2ContactAddress";
import { Step3ProfessionalData } from "@/components/admission-form/Step3ProfessionalData";
import { Step4BankDetails } from "@/components/admission-form/Step4BankDetails";
import { Step5DocumentsTerms } from "@/components/admission-form/Step5DocumentsTerms";
import { Position, MembershipStatus } from "@/types/auth";
import { toast as sonnerToast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Importando Tabs

// --- Validação com Zod (Reutilizando o esquema) ---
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
    { id: "personal", title: "Dados Pessoais", icon: User, fields: ["fullName", "email", "cpf", "rg", "birthDate", "nationality", "maritalStatus"] },
    { id: "contact", title: "Contato e Endereço", icon: Contact, fields: ["phone", "address.cep", "address.street", "address.number", "address.complement", "address.neighborhood", "address.city", "address.state"] },
    { id: "professional", title: "Dados Profissionais", icon: Briefcase, fields: ["position", "department", "hireDate", "salary", "workload", "storeIds"] },
    { id: "bank", title: "Dados Bancários", icon: Banknote, fields: ["bankDetails.bank", "bankDetails.agency", "bankDetails.account"] },
    { id: "docs", title: "Documentos e Termos", icon: FileText, fields: ["digitalSignature", "lgpdAccepted"] },
];

const statusConfig: Record<MembershipStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: React.ElementType }> = {
  PENDENTE: { label: "Pendente", variant: "secondary", icon: Clock },
  APROVADO: { label: "Aprovado", variant: "default", icon: CheckCircle },
  REJEITADO: { label: "Rejeitado", variant: "destructive", icon: User },
  REVISAR_DOCUMENTOS: { label: "Revisar Docs", variant: "outline", icon: FileWarning },
};

export default function Onboarding() {
  const { allUsers, updateUser, validateAndUseInviteCode, markInviteCodeAsUsed } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [codeInput, setCodeInput] = useState(searchParams.get('code') || "");
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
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
    mode: "onChange", // Adiciona modo onChange para revalidação contínua
  });
  
  const { isValid } = form.formState; // Captura o estado de validade

  // Resetar o formulário quando o usuário alvo muda
  useEffect(() => {
    if (targetUser) {
        form.reset(defaultValues);
    }
  }, [targetUser, form, defaultValues]);
  
  // Função para salvar o estado atual do formulário no localStorage (via AuthContext)
  const saveStepData = async () => {
    // Não é mais necessário, o RHF gerencia o estado.
  };

  // A navegação por botões é removida, mas mantemos a validação para a submissão final.
  const nextStep = async () => {
    // Lógica de navegação sequencial removida, agora usamos abas.
  };

  const prevStep = () => {
    // Lógica de navegação sequencial removida, agora usamos abas.
  };

  const onSubmit = async (data: AdmissionFormValues) => {
    if (!targetUser) return;
    setIsSubmitting(true);
    try {
      // 1. Atualiza o usuário com todos os dados da ficha E o novo status
      // Se o status anterior era REVISAR_DOCUMENTOS, ele volta para PENDENTE (aguardando análise)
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

  // Definindo renderForm como um componente interno ou passando as props necessárias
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
                    <TabsContent value="professional"><Step3ProfessionalData control={form.control} setValue={form.setValue} getValues={form.getValues} /></TabsContent>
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