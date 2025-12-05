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
import { User as UserIcon, Lock, Briefcase, Building2, Settings } from "lucide-react";
import { EditableSelect } from "../EditableSelect";
import { ManageDepartmentsModal } from "./ManageDepartmentsModal";
import { ManagePositionsModal } from "./ManagePositionsModal";
import { ScrollArea } from "@/components/ui/scroll-area"; // Importação adicionada

// Simulação de armazenamento de Cargos e Departamentos
const DEPARTMENTS_KEY = "hr_departments";
const POSITIONS_KEY = "hr_positions";

function getDepartments() {
    return JSON.parse(localStorage.getItem(DEPARTMENTS_KEY) || '["Comercial", "TI", "Financeiro", "Logística"]');
}

function getPositions() {
    const dynamicPositions = JSON.parse(localStorage.getItem(POSITIONS_KEY) || '[]');
    const allPositions = [...new Set([...POSITIONS, ...dynamicPositions])];
    return allPositions.filter(p => p !== 'CEO');
}

const admissionSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  email: z.string().min(1, "Email é obrigatório.").refine(val => val.includes('@') && val.includes('.'), {
    message: "Email inválido (deve conter '@' e '.').",
  }),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
  position: z.string().min(1, "Cargo é obrigatório."),
  department: z.string().min(1, "Departamento é obrigatório."),
});

type AdmissionFormValues = z.infer<typeof admissionSchema>;

interface InitiateAdmissionModalProps {
  open: boolean;
  onClose: () => void;
}

export function InitiateAdmissionModal({ open, onClose }: InitiateAdmissionModalProps) {
  const { createEmployee, user: currentUser } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [departments, setDepartments] = useState<string[]>(getDepartments);
  const [positions, setPositions] = useState<string[]>(getPositions);
  
  const [isManageDeptModalOpen, setIsManageDeptModalOpen] = useState(false);
  const [isManagePosModalOpen, setIsManagePosModalOpen] = useState(false);

  const canManage = currentUser?.position === 'CEO' || currentUser?.position === 'DIRETOR';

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

  const onSubmit = async (data: AdmissionFormValues) => {
    setIsSubmitting(true);
    try {
      await createEmployee({
        ...data,
        position: data.position as Position,
        storeIds: [],
        salary: 0,
        workload: "",
      });
      
      form.reset();
      onClose();
      sonnerToast.success("Usuário criado com sucesso!", {
        description: `O acesso para ${data.fullName} foi criado.`,
      });
      
    } catch (error: any) {
      sonnerToast.error("Erro ao criar usuário", {
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };
  
  useEffect(() => {
    if (!open) {
        form.reset();
    }
  }, [open, form]);


  return (
    <>
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className="w-full max-w-4xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-2xl flex items-center gap-2">
              <UserIcon className="w-6 h-6" />
              Criar Novo Usuário
            </DialogTitle>
            <DialogDescription>
              Preencha os dados básicos para criar um novo perfil de acesso.
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-6 py-4">
                  
                  {/* Gerenciamento de Cargos/Departamentos */}
                  {canManage && (
                    <div className="p-4 border rounded-lg bg-muted/50 space-y-3">
                        <h3 className="text-lg font-semibold flex items-center gap-2">
                            <Settings className="w-5 h-5" />
                            Gerenciar Opções de RH
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Button type="button" variant="outline" onClick={() => setIsManagePosModalOpen(true)} className="gap-2">
                                <Briefcase className="w-4 h-4" />
                                Gerenciar Cargos
                            </Button>
                            <Button type="button" variant="outline" onClick={() => setIsManageDeptModalOpen(true)} className="gap-2">
                                <Building2 className="w-4 h-4" />
                                Gerenciar Departamentos
                            </Button>
                        </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="fullName" render={({ field }) => (
                          <FormItem className="md:col-span-2">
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
                                  canAdd={false} // Desabilitado aqui
                                  onAdd={() => {}}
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
                                  canAdd={false} // Desabilitado aqui
                                  onAdd={() => {}}
                              />
                          </FormControl>
                          <FormMessage />
                          </FormItem>
                      )} />
                  </div>
                </div>
              </ScrollArea>
              <DialogFooter className="pt-4 border-t">
                <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting ? "Criando..." : "Criar Usuário"}
                  <UserIcon className="w-4 h-4 ml-2" />
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      
      {/* Modais de Gerenciamento */}
      <ManageDepartmentsModal 
        open={isManageDeptModalOpen} 
        onClose={() => setIsManageDeptModalOpen(false)} 
        onUpdate={setDepartments}
      />
      <ManagePositionsModal 
        open={isManagePosModalOpen} 
        onClose={() => setIsManagePosModalOpen(false)} 
        onUpdate={setPositions}
      />
    </>
  );
}