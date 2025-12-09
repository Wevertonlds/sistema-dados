import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { getHierarchyByPosition } from "@/lib/hierarchy";
import { Position } from "@/types/auth";
import { ScrollArea } from "./ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const employeeSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  email: z.string().email("Email inválido."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
  confirmPassword: z.string().min(6, "A confirmação de senha é obrigatória."),
  position: z.string().min(1, "O cargo é obrigatório."),
  department: z.string().min(1, "Departamento é obrigatório."),
  storeIds: z.array(z.string()).min(1, "Selecione pelo menos uma loja."),
}).refine((data) => data.password === data.confirmPassword, {
  message: "As senhas não coincidem.",
  path: ["confirmPassword"],
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

interface CreateEmployeeModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateEmployeeModal({ open, onClose }: CreateEmployeeModalProps) {
  const { createEmployee, stores, positions } = useAuth();
  
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      position: "VENDEDOR",
      department: getHierarchyByPosition("VENDEDOR").department,
      storeIds: [],
    },
  });

  const selectedPosition = form.watch('position');
  const { setValue, reset } = form; // Desestruturando para usar no useEffect

  useEffect(() => {
    if (selectedPosition) {
      const hierarchy = getHierarchyByPosition(selectedPosition);
      // Usamos setValue diretamente para evitar que o objeto 'form' seja uma dependência
      // e para garantir que a atualização do campo derivado seja rápida.
      setValue('department', hierarchy.department, { shouldValidate: false, shouldDirty: true });
    }
  }, [selectedPosition, setValue]); // Dependência 'setValue' é estável

  useEffect(() => {
    if (!open) {
      // Resetar o formulário quando o modal fechar
      reset();
    }
  }, [open, reset]);

  const onSubmit = async (data: EmployeeFormValues) => {
    try {
      const { confirmPassword, ...employeeData } = data;
      await createEmployee({
        ...employeeData,
        cpf: "", 
        rg: "", 
        birthDate: "", 
        nationality: "", 
        maritalStatus: "", 
        phone: "", 
        hireDate: "", 
        salary: 0, 
        workload: "",
        // Adicionando campos de endereço e banco vazios para evitar erros de tipo
        address: { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
        bankDetails: { bank: "", agency: "", account: "" },
        digitalSignature: "",
        lgpdAccepted: false,
      });
      onClose();
    } catch (error) {
      console.error(error);
    }
  };

  const selectedStoreIds = form.watch('storeIds');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Criar Novo Colaborador</DialogTitle>
          <DialogDescription>
            Preencha os dados para criar um novo perfil de acesso.
          </DialogDescription>
        </DialogHeader>
        {/* Renderiza o formulário APENAS se o modal estiver aberto para garantir a montagem/desmontagem correta dos Portals */}
        {open && (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
              <ScrollArea className="flex-1 pr-4">
                <div className="space-y-4 py-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="fullName" render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Nome Completo</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl><Input type="email" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <div />
                    <FormField control={form.control} name="password" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Senha Inicial</FormLabel>
                        <FormControl><Input type="password" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="confirmPassword" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Confirmar Senha</FormLabel>
                        <FormControl><Input type="password" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="position" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cargo</FormLabel>
                        <FormControl>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecione um cargo" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {positions.map((position) => (
                                <SelectItem key={position} value={position}>
                                  {position.replace(/_/g, ' ')}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="department" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Departamento</FormLabel>
                        <FormControl><Input {...field} disabled /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="storeIds" render={() => (
                    <FormItem className="border-t pt-4">
                      <FormLabel className="text-base font-medium">Loja(s) de Atuação</FormLabel>
                      <div className="grid grid-cols-2 gap-4 pt-2">
                        {stores.map((store) => (
                          <div key={store.id} className="flex items-center space-x-2">
                            <FormControl>
                              <Checkbox
                                id={`store-${store.id}`}
                                checked={selectedStoreIds.includes(store.id)}
                                onCheckedChange={(checked) => {
                                  const newStoreIds = checked
                                    ? [...selectedStoreIds, store.id]
                                    : selectedStoreIds.filter((id) => id !== store.id);
                                  form.setValue('storeIds', newStoreIds, { shouldValidate: true });
                                }}
                              />
                            </FormControl>
                            <Label htmlFor={`store-${store.id}`} className="text-sm font-normal cursor-pointer">
                              {store.name}
                            </Label>
                          </div>
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </ScrollArea>
              <DialogFooter className="pt-4 border-t">
                <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Criando..." : "Criar Perfil"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}