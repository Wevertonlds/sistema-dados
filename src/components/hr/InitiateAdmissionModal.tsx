import { useState, useEffect, useMemo } from "react";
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
import { Key, User as UserIcon, Lock } from "lucide-react";
import { InviteCodeModal } from "./InviteCodeModal";
import { EditableSelect } from "../EditableSelect"; // Importando EditableSelect

// Simulação de armazenamento de Cargos e Departamentos
const DEPARTMENTS_KEY = "hr_departments";
const POSITIONS_KEY = "hr_positions";

function getDepartments() {
    return JSON.parse(localStorage.getItem(DEPARTMENTS_KEY) || '["Comercial", "TI", "Financeiro", "Logística"]');
}
function saveDepartments(departments: string[]) {
    localStorage.setItem(DEPARTMENTS_KEY, JSON.stringify(departments));
}

function getPositions() {
    // Combina POSITIONS fixos com quaisquer cargos adicionados dinamicamente
    const dynamicPositions = JSON.parse(localStorage.getItem(POSITIONS_KEY) || '[]');
    const allPositions = [...new Set([...POSITIONS, ...dynamicPositions])];
    return allPositions.filter(p => p !== 'CEO');
}
function savePositions(positions: string[]) {
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(positions));
}

const admissionSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  email: z.string().min(1, "Email é obrigatório.").refine(val => val.includes('@') && val.includes('.'), {
    message: "Email inválido (deve conter '@' e '.').",
  }),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
  position: z.string().min(1, "Cargo é obrigatório."), // Mudado para string para aceitar novos cargos
  department: z.string().min(1, "Departamento é obrigatório."),
});

type AdmissionFormValues = z.infer<typeof admissionSchema>;

interface InitiateAdmissionModalProps {
  open: boolean;
  onClose: () => void;
}

export function InitiateAdmissionModal({ open, onClose }: InitiateAdmissionModalProps) {
  const { createNewAdmission, user: currentUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userToInvite, setUserToInvite] = useState<User | null>(null);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  
  const [departments, setDepartments] = useState<string[]>(getDepartments);
  const [positions, setPositions] = useState<string[]>(getPositions);

  const canAdd = currentUser?.position === 'CEO' || currentUser?.position === 'DIRETOR'; // Apenas CEO/DIRETOR podem adicionar novos

  const form = useForm<AdmissionFormValues>({
    resolver: zodResolver(admissionSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      position: "VENDEDOR",
      department: "Comercial",
    },
  });

  const handleAddDepartment = (newDept: string) => {
    const updated = [...departments, newDept].sort();
    saveDepartments(updated);
    setDepartments(updated);
    sonnerToast.success(`Departamento '${newDept}' adicionado.`);
  };
  
  const handleAddPosition = (newPos: string) => {
    const updated = [...positions, newPos].sort();
    savePositions(updated);
    setPositions(updated);
    sonnerToast.success(`Cargo '${newPos}' adicionado.`);
  };

  const onSubmit = async (data: AdmissionFormValues) => {
    setIsSubmitting(true);
    try {
      // Passa a senha e garante que a posição seja tratada como Position (embora possa ser nova)
      const newUser = await createNewAdmission({
        ...data,
        position: data.position as Position, // Força o cast, pois o AuthContext lida com a hierarquia
        storeIds: [],
        salary: 0,
        workload: "",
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
              <FormField control={form.control} name="password" render={({ field }) => (
                <FormItem>
                  <FormLabel className="flex items-center gap-2"><Lock className="w-4 h-4" /> Senha Inicial</FormLabel>
                  <FormControl><Input type="password" placeholder="Defina uma senha inicial" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="position" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cargo</FormLabel>
                    <FormControl>
                        <EditableSelect
                            value={field.value}
                            onChange={field.onChange}
                            options={positions}
                            placeholder="Selecione o cargo..."
                            label="Cargo"
                            canAdd={canAdd}
                            onAdd={handleAddPosition}
                        />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="department" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Departamento</FormLabel>
                    <FormControl>
                        <EditableSelect
                            value={field.value}
                            onChange={field.onChange}
                            options={departments}
                            placeholder="Selecione o departamento..."
                            label="Departamento"
                            canAdd={canAdd}
                            onAdd={handleAddDepartment}
                        />
                    </FormControl>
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