import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { User, Position } from "@/types/auth";
import { User as UserIcon, Contact, Briefcase, Banknote, FileText, Save } from "lucide-react";
import { Step1PersonalData } from "@/components/admission-form/Step1PersonalData";
import { Step2ContactAddress } from "@/components/admission-form/Step2ContactAddress";
import { Step3ProfessionalData } from "@/components/admission-form/Step3ProfessionalData";
import { Step4BankDetails } from "@/components/admission-form/Step4BankDetails";
import { Step5DocumentsTerms } from "@/components/admission-form/Step5DocumentsTerms";
import { useAuth } from "@/contexts/AuthContext";
import { toast as sonnerToast } from "sonner";

// --- Validação com Zod (Reutilizando o esquema) ---
const admissionSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  email: z.string().email("Email inválido."),
  cpf: z.string().min(11, "CPF inválido.").optional().or(z.literal('')),
  rg: z.string().min(5, "RG inválido.").optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  nationality: z.string().optional().or(z.literal('')),
  maritalStatus: z.string().optional().or(z.literal('')),
  
  phone: z.string().optional().or(z.literal('')),
  address: z.object({
    cep: z.string().optional().or(z.literal('')),
    street: z.string().optional().or(z.literal('')),
    number: z.string().optional().or(z.literal('')),
    complement: z.string().optional(),
    neighborhood: z.string().optional().or(z.literal('')),
    city: z.string().optional().or(z.literal('')),
    state: z.string().optional().or(z.literal('')),
  }).partial(),

  position: z.string().min(1, "Cargo é obrigatório."),
  department: z.string().optional().or(z.literal('')),
  hireDate: z.string().optional().or(z.literal('')),
  salary: z.coerce.number().optional().or(z.literal(0)),
  workload: z.string().optional().or(z.literal('')),
  storeIds: z.array(z.string()).optional(),

  bankDetails: z.object({
    bank: z.string().optional().or(z.literal('')),
    agency: z.string().optional().or(z.literal('')),
    account: z.string().optional().or(z.literal('')),
  }).partial(),

  digitalSignature: z.string().optional().or(z.literal('')),
  lgpdAccepted: z.boolean().optional(),
});

type AdmissionFormValues = z.infer<typeof admissionSchema>;

interface EditAdmissionFormProps {
  user: User;
  onSave: () => void;
}

export function EditAdmissionForm({ user, onSave }: EditAdmissionFormProps) {
  const { updateUser } = useAuth();

  const defaultValues = useMemo(() => ({
    fullName: user.fullName || "",
    email: user.email || "",
    position: user.position || "VENDEDOR",
    department: user.department || "",
    hireDate: user.hireDate || "",
    salary: user.salary || 0,
    workload: user.workload || "",
    storeIds: user.storeIds || [], // Garante que seja um array vazio se for null
    lgpdAccepted: user.lgpdAccepted || false,
    digitalSignature: user.digitalSignature || "",
    
    cpf: user.cpf || "",
    rg: user.rg || "",
    birthDate: user.birthDate || "",
    nationality: user.nationality || "",
    maritalStatus: user.maritalStatus || "",
    phone: user.phone || "",
    
    address: {
        cep: user.address?.cep || "",
        street: user.address?.street || "",
        number: user.address?.number || "",
        complement: user.address?.complement || "",
        neighborhood: user.address?.neighborhood || "",
        city: user.address?.city || "",
        state: user.address?.state || "",
    },
    bankDetails: {
        bank: user.bankDetails?.bank || "",
        agency: user.bankDetails?.agency || "",
        account: user.bankDetails?.account || "",
    },
  }), [user]);

  const form = useForm<AdmissionFormValues>({
    resolver: zodResolver(admissionSchema.partial()), // Permite submissão parcial para edição
    defaultValues: defaultValues,
  });
  
  useEffect(() => {
      // Garante que o formulário seja resetado com os dados mais recentes do usuário
      form.reset(defaultValues);
  }, [defaultValues, form]);

  const onSubmit = async (data: Partial<AdmissionFormValues>) => {
    try {
      // O updateUser no AuthContext agora lida com a mesclagem profunda,
      // então podemos passar os dados diretamente.
      await updateUser(user.id, {
        ...data,
        position: data.position as Position,
      });
      sonnerToast.success("Ficha de admissão atualizada com sucesso!");
      onSave();
    } catch (error: any) {
      sonnerToast.error("Erro ao salvar ficha", {
        description: error.message,
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <Tabs defaultValue="personal">
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-5 h-auto">
            <TabsTrigger value="personal"><UserIcon className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Pessoal</span></TabsTrigger>
            <TabsTrigger value="contact"><Contact className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Contato</span></TabsTrigger>
            <TabsTrigger value="professional"><Briefcase className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Profissional</span></TabsTrigger>
            <TabsTrigger value="bank"><Banknote className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Bancário</span></TabsTrigger>
            <TabsTrigger value="docs"><FileText className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Docs/Termos</span></TabsTrigger>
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
          <Button type="submit" disabled={form.formState.isSubmitting} className="gap-2">
            <Save className="w-4 h-4" />
            {form.formState.isSubmitting ? "Salvando..." : "Salvar Edições"}
          </Button>
        </div>
      </form>
    </Form>
  );
}