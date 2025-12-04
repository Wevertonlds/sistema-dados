import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { User, MembershipStatus } from "@/types/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, User as UserIcon, Contact, Briefcase, Banknote, FileText, Check, X, FileWarning, History, GraduationCap, Edit } from "lucide-react";
import { format } from "date-fns";
import { ReviewSection } from "@/components/admission-review/ReviewSection";
import { ApprovalHistory } from "@/components/admission-review/ApprovalHistory";
import { ActionModal } from "@/components/admission-review/ActionModal";
import { TrainingProgressPanel } from "@/components/admission-review/TrainingProgressPanel";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EditAdmissionForm } from "@/components/hr/EditAdmissionForm"; // Importando o novo componente
import { toast as sonnerToast } from "sonner";

const statusConfig: Record<MembershipStatus, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  PENDENTE: { label: "Pendente", variant: "secondary" },
  APROVADO: { label: "Aprovado", variant: "default" },
  REJEITADO: { label: "Rejeitado", variant: "destructive" },
  REVISAR_DOCUMENTOS: { label: "Revisar Docs", variant: "outline" },
};

export default function AdmissionReview() {
  const { userId } = useParams<{ userId: string }>();
  const { allUsers, updateMembershipStatus, generateInviteCode } = useAuth();
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<MembershipStatus | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false); // Novo estado para o modal de edição

  const user = useMemo(() => allUsers.find(u => u.id === userId), [allUsers, userId]);

  if (!user) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-bold">Associado não encontrado</h2>
        <Button asChild variant="link" className="mt-4">
          <Link to="/hr">Voltar para a lista</Link>
        </Button>
      </div>
    );
  }

  const handleActionClick = (action: MembershipStatus) => {
    setSelectedAction(action);
    setIsActionModalOpen(true);
  };

  const handleConfirmAction = async (status: MembershipStatus, notes: string) => {
    let finalNotes = notes;
    
    if (status === "REVISAR_DOCUMENTOS") {
        try {
            // 1. Gerar um novo código de convite
            const newCode = await generateInviteCode(user.id);
            
            // 2. Adicionar o código e o link nas notas
            const onboardingLink = `${window.location.origin}/onboarding?code=${newCode}`;
            finalNotes = `${notes}\n\n[CÓDIGO DE REVISÃO: ${newCode}]\nLink: ${onboardingLink}`;
            
            sonnerToast.info("Novo código de revisão gerado.", { description: `Código: ${newCode}` });
        } catch (error) {
            sonnerToast.error("Erro ao gerar código de convite.");
            return;
        }
    }
    
    // 3. Atualizar o status do usuário com as notas (incluindo o código, se aplicável)
    updateMembershipStatus(user.id, status, finalNotes);
  };

  const status = user.membershipStatus || "PENDENTE";
  const config = statusConfig[status];

  const personalData = [
    { label: "Nome Completo", value: user.fullName },
    { label: "Email", value: user.email },
    { label: "CPF", value: user.cpf },
    { label: "RG", value: user.rg },
    { label: "Data de Nascimento", value: user.birthDate ? format(new Date(user.birthDate), "dd/MM/yyyy") : "" },
    { label: "Nacionalidade", value: user.nationality },
    { label: "Estado Civil", value: user.maritalStatus },
  ];

  const contactData = [
    { label: "Telefone", value: user.phone },
    { label: "CEP", value: user.address?.cep },
    { label: "Rua e Número", value: `${user.address?.street || ''}, ${user.address?.number || ''}`.trim().replace(/^, | ,$/g, '') },
    { label: "Complemento", value: user.address?.complement },
    { label: "Bairro", value: user.address?.neighborhood },
    { label: "Cidade/UF", value: `${user.address?.city || ''} / ${user.address?.state || ''}`.trim().replace(/^ \/ | \/ $/g, '') },
  ];
  
  const professionalData = [
    { label: "Cargo", value: user.position },
    { label: "Departamento", value: user.department },
    { label: "Data de Admissão", value: user.hireDate ? format(new Date(user.hireDate), "dd/MM/yyyy") : "" },
    { label: "Salário", value: user.salary?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) },
    { label: "Carga Horária", value: user.workload },
  ];
  
  const bankData = [
    { label: "Banco", value: user.bankDetails?.bank },
    { label: "Agência", value: user.bankDetails?.agency },
    { label: "Conta", value: user.bankDetails?.account },
  ];

  return (
    <>
      <div className="flex items-center gap-4 mb-6">
        <Button asChild variant="outline" size="icon">
          <Link to="/hr"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Análise de Ficha de Admissão</h1>
          <p className="text-muted-foreground">Revise os dados e tome uma ação.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setIsEditModalOpen(true)} className="ml-auto gap-2">
            <Edit className="w-4 h-4" />
            Editar Ficha
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Coluna de Ações e Resumo (Esquerda no Desktop) */}
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <CardTitle>{user.fullName}</CardTitle>
              <CardDescription>{user.position}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Status Atual</span>
                <Badge variant={config.variant}>{config.label}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Membro Desde</span>
                <span className="text-sm">{format(new Date(user.createdAt), "dd/MM/yyyy")}</span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Ações</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              <Button onClick={() => handleActionClick("APROVADO")} className="w-full gap-2"><Check className="w-4 h-4"/> Aprovar</Button>
              <Button onClick={() => handleActionClick("REJEITADO")} variant="destructive" className="w-full gap-2"><X className="w-4 h-4"/> Rejeitar</Button>
              <Button onClick={() => handleActionClick("REVISAR_DOCUMENTOS")} variant="outline" className="w-full col-span-2 gap-2"><FileWarning className="w-4 h-4"/> Pedir Revisão</Button>
            </CardContent>
          </Card>
          <ApprovalHistory history={user.approvalHistory || []} />
        </div>

        {/* Coluna de Detalhes (Direita no Desktop) */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="personal">
            <TabsList className="grid w-full grid-cols-3 md:grid-cols-6 h-auto">
              <TabsTrigger value="personal"><UserIcon className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Pessoal</span></TabsTrigger>
              <TabsTrigger value="contact"><Contact className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Contato</span></TabsTrigger>
              <TabsTrigger value="professional"><Briefcase className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Profissional</span></TabsTrigger>
              <TabsTrigger value="bank"><Banknote className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Bancário</span></TabsTrigger>
              <TabsTrigger value="docs"><FileText className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Docs</span></TabsTrigger>
              <TabsTrigger value="training"><GraduationCap className="w-4 h-4 sm:mr-2"/> <span className="hidden sm:inline">Trilha</span></TabsTrigger>
            </TabsList>
            <TabsContent value="personal" className="mt-4"><ReviewSection title="Dados Pessoais" icon={UserIcon} data={personalData} /></TabsContent>
            <TabsContent value="contact" className="mt-4"><ReviewSection title="Contato e Endereço" icon={Contact} data={contactData} /></TabsContent>
            <TabsContent value="professional" className="mt-4"><ReviewSection title="Dados Profissionais" icon={Briefcase} data={professionalData} /></TabsContent>
            <TabsContent value="bank" className="mt-4"><ReviewSection title="Dados Bancários" icon={Banknote} data={bankData} /></TabsContent>
            <TabsContent value="docs" className="mt-4">
                <ReviewSection title="Documentos e Termos" icon={FileText} data={[]}>
                    <div className="mt-6 border-t pt-6 space-y-4">
                        <div className="text-sm"><span className="font-medium text-muted-foreground">Assinatura Digital:</span> {user.digitalSignature || "Não preenchida"}</div>
                        <div className="text-sm"><span className="font-medium text-muted-foreground">Termo LGPD Aceito:</span> <Badge variant={user.lgpdAccepted ? "default" : "destructive"}>{user.lgpdAccepted ? "Sim" : "Não"}</Badge></div>
                        <div className="text-sm text-muted-foreground italic">A visualização de documentos enviados será implementada em uma futura integração.</div>
                    </div>
                </ReviewSection>
            </TabsContent>
            <TabsContent value="training" className="mt-4">
                <TrainingProgressPanel user={user} />
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {selectedAction && (
        <ActionModal
          open={isActionModalOpen}
          onClose={() => setIsActionModalOpen(false)}
          onConfirm={handleConfirmAction}
          action={selectedAction}
        />
      )}
      
      {/* Modal de Edição */}
      <Dialog open={isEditModalOpen} onOpenChange={setIsEditModalOpen}>
        <DialogContent className="max-w-xs sm:max-w-lg md:max-w-3xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Editar Ficha de {user.fullName}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto">
            <EditAdmissionForm 
                user={user} 
                onSave={() => setIsEditModalOpen(false)} 
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}