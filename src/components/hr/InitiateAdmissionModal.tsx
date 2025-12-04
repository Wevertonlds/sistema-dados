import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { POSITIONS } from "@/lib/hierarchy";
import { User, Position } from "@/types/auth";
import { toast as sonnerToast } from "sonner";
import { Key, User as UserIcon } from "lucide-react";
import { InviteCodeModal } from "./InviteCodeModal";

const admissionSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  // Validação de email relaxada para testes: verifica se tem @ e .
  email: z.string().min(1, "Email é obrigatório.").refine(val => val.includes('@') && val.includes('.'), {
    message: "Email inválido (deve conter '@' e '.').",
  }),
  position: z.custom<Position>(val => POSITIONS.includes(val as Position), { message: "Cargo inválido." }),
  department: z.string().min(1, "Departamento é obrigatório."),
});

type AdmissionFormValues = z.infer<typeof admissionSchema>;

interface InitiateAdmissionModalProps {
  open: boolean;
  onClose: () => void;
}

export function InitiateAdmissionModal({ open, onClose }: InitiateAdmissionModalProps) {
  const { createNewAdmission } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userToInvite, setUserToInvite] = useState<User | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);

  const form = useForm<AdmissionFormValues>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      fullName: "",
      email: "",
      position: "VENDEDOR",
      department: "",
    },
  });

  const onSubmit = async (data: AdmissionFormValues) => {
    setIsSubmitting(true);
    try {
      // Cria o usuário no status PENDENTE e retorna o objeto User
      const newUser = await createNewAdmission({
        ...data,
        storeIds: [], // Lojas serão preenchidas pelo contratado ou editadas pelo RH
        salary: 0,
        workload: "",
        // Campos mínimos para criar o registro
      });
      
      if (newUser) {
        setUserToInvite(newUser);
        setIsInviteModalOpen(true);
        form.reset();
      }
    } catch (error: any) {
      sonnerToast.error("Erro ao iniciar admissão", {
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleCloseInviteModal = () => {
      setIsInviteModalOpen(false);
      setUserToInvite(null);
      onClose();
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="w-full max-w-md sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
                <UserIcon className="w-5 h-5" />
                Iniciar Nova Admissão
            </DialogTitle>
            <DialogDescription>
              Preencha os dados básicos para gerar um código de convite para o novo associado.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
              <FormField control={form.control} name="fullName" render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome Completo</FormLabel>
                  <FormControl><Input placeholder="Nome do novo associado" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl><Input type="email" placeholder="email@empresa.com" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="position" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cargo</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o cargo..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {POSITIONS.filter(p => p !== 'CEO').map(pos => (
                          <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="department" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Departamento</FormLabel>
                    <FormControl><Input placeholder="Ex: Comercial" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Criando..." : "Gerar Código de Convite"}
                  <Key className="w-4 h-4 ml-2" />
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {userToInvite && (
        <InviteCodeModal
          open={isInviteModalOpen}
          onClose={handleCloseInviteModal}
          targetUser={userToInvite}
        />
      )}
    </>
  );
}