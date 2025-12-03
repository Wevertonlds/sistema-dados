import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { toast as sonnerToast } from "sonner";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { Step1PersonalData } from "@/components/admission-form/Step1PersonalData";
import { Step2ContactAddress } from "@/components/admission-form/Step2ContactAddress";
import { Step3ProfessionalData } from "@/components/admission-form/Step3ProfessionalData";
import { Step4BankDetails } from "@/components/admission-form/Step4BankDetails";
import { Step5DocumentsTerms } from "@/components/admission-form/Step5DocumentsTerms";
import { Position } from "@/types/auth";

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
    neighborhood: z.string().min(3, "Bairro é obrigatório."),
    city: z.string().min(3, "Cidade é obrigatória."),
    state: z.string().length(2, "UF deve ter 2 letras."),
  }),

  // Etapa 3: Dados Profissionais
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
  uploadedDocuments: z.array(z.any()).optional(), // Simples por enquanto
  digitalSignature: z.string().min(5, "Assinatura digital é obrigatória."),
  lgpdAccepted: z.boolean().refine(val => val === true, {
    message: "Você deve aceitar o termo LGPD.",
  }),
});

type AdmissionFormValues = z.infer<typeof admissionSchema>;

// --- Componente Principal ---
export default function AdmissionForm() {
  const [currentStep, setCurrentStep] = useState(0);
  const navigate = useNavigate();
  const { createNewAdmission } = useAuth();

  const form = useForm<AdmissionFormValues>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      lgpdAccepted: false,
      storeIds: [],
      address: {},
      bankDetails: {},
    },
  });

  const steps = [
    { id: "personal", title: "Dados Pessoais", fields: ["fullName", "email", "cpf", "rg", "birthDate", "nationality", "maritalStatus"] },
    { id: "contact", title: "Contato e Endereço", fields: ["phone", "address.cep", "address.street", "address.number", "address.complement", "address.neighborhood", "address.city", "address.state"] },
    { id: "professional", title: "Dados Profissionais", fields: ["position", "department", "hireDate", "salary", "workload", "storeIds"] },
    { id: "bank", title: "Dados Bancários", fields: ["bankDetails.bank", "bankDetails.agency", "bankDetails.account"] },
    { id: "docs", title: "Documentos e Termos", fields: ["digitalSignature", "lgpdAccepted"] },
  ];

  const nextStep = async () => {
    const fields = steps[currentStep].fields;
    const output = await form.trigger(fields as any, { shouldFocus: true });
    if (output) {
      setCurrentStep(prev => Math.min(prev + 1, steps.length - 1));
    }
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const onSubmit = async (data: AdmissionFormValues) => {
    try {
      // A posição precisa ser do tipo Position
      const submissionData = { ...data, position: data.position as Position };
      await createNewAdmission(submissionData);
      sonnerToast.success("Ficha de admissão enviada com sucesso!", {
        description: "Aguarde a análise e aprovação do RH.",
      });
      navigate("/hr");
    } catch (error: any) {
      sonnerToast.error("Erro ao enviar ficha", {
        description: error.message,
      });
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Ficha de Admissão de Associado</h1>
          <p className="text-muted-foreground">Preencha todas as etapas para concluir o cadastro.</p>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Etapa {currentStep + 1} de {steps.length}: {steps[currentStep].title}</CardTitle>
          <CardDescription>Forneça as informações solicitadas abaixo.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <div className="min-h-[350px]">
                {currentStep === 0 && <Step1PersonalData control={form.control} />}
                {currentStep === 1 && <Step2ContactAddress control={form.control} />}
                {currentStep === 2 && <Step3ProfessionalData control={form.control} setValue={form.setValue} getValues={form.getValues} />}
                {currentStep === 3 && <Step4BankDetails control={form.control} />}
                {currentStep === 4 && <Step5DocumentsTerms control={form.control} />}
              </div>

              <div className="flex justify-between pt-8 border-t">
                <Button type="button" variant="outline" onClick={prevStep} disabled={currentStep === 0}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Anterior
                </Button>
                
                {currentStep < steps.length - 1 ? (
                  <Button type="button" onClick={nextStep}>
                    Próximo
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                ) : (
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? "Enviando..." : "Enviar Ficha"}
                    <Send className="w-4 h-4 ml-2" />
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
}