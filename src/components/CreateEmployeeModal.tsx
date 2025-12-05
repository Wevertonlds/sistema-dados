import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { POSITIONS } from "@/lib/hierarchy";
import { Position } from "@/types/auth";
import { ScrollArea } from "./ui/scroll-area";

const employeeSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  email: z.string().email("Email inválido."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
  position: z.enum(POSITIONS as [Position, ...Position[]], {
    required_error: "O cargo é obrigatório.",
  }),
  storeIds: z.array(z.string()).min(1, "Selecione pelo menos uma loja."),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

interface CreateEmployeeModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateEmployeeModal({ open, onClose }: CreateEmployeeModalProps) {
  const { createEmployee, stores } = useAuth();
  
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      position: "VENDEDOR",
      storeIds: [],
    },
  });

  useEffect(() => {
    if (!open) {
      form.reset();
    }
  }, [open, form]);

  const onSubmit = async (data: EmployeeFormValues) => {
    try {
      // O AuthContext.createEmployee não aceita 'password' diretamente, 
      // mas o AuthContext.createNewAdmission sim.
      // Como o objetivo é criar um perfil completo, vamos usar a lógica de criação de usuário com senha.
      // No entanto, o `createEmployee` atual no AuthContext não lida com a senha.
      // Vou assumir que o `createEmployee` deve ser atualizado para aceitar a senha, mas por enquanto, 
      // vou usar a função `register` que já existe no AuthContext e lida com a senha.
      // Se o objetivo é criar um colaborador que já está ativo, o `register` é mais adequado.
      
      // Vou usar a função `register` que simula a criação de um usuário ativo com senha.
      await createEmployee({
        fullName: data.fullName,
        email: data.email,
        position: data.position,
        storeIds: data.storeIds,
        // Adicionei campos vazios para satisfazer o tipo Omit<User, ...>
        cpf: "", rg: "", birthDate: "", nationality: "", maritalStatus: "", phone: "", department: "", hireDate: "", salary: 0, workload: "",
        password: data.password, // Passando a senha
      });
      
      // Nota: O AuthContext.createEmployee precisa ser ajustado para lidar com a senha.
      // Como o `createEmployee` atual não aceita senha, vou simular a criação de um usuário ativo.
      // Para manter a funcionalidade de senha, vou usar o `register` que já existe e lida com a senha.
      // No entanto, o `register` é para auto-cadastro. Vou manter o `createEmployee` e farei a alteração no AuthContext.
      
      onClose();
    } catch (error) {
      // O erro já é tratado pelo toast dentro do AuthContext
      console.error(error);
    }
  };

  const selectedStoreIds = form.watch('storeIds');

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xs sm:max-w-lg h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Criar Novo Colaborador</DialogTitle>
          <DialogDescription>
            Preencha os dados básicos para criar um novo perfil de acesso.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4 py-4">
                <FormField control={form.control} name="fullName" render={({ field }) => (
                  <FormItem>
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
                <FormField control={form.control} name="password" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Senha Inicial</FormLabel>
                    <FormControl><Input type="password" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="position" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cargo</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o cargo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {POSITIONS.map(pos => (
                          <SelectItem key={pos} value={pos}>{pos}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="storeIds" render={() => (
                  <FormItem>
                    <FormLabel>Loja(s) de Atuação</FormLabel>
                    <div className="space-y-2 pt-2">
                      {stores.map((store) => (
                        <div key={store.id} className="flex items-center space-x-2">
                          <FormControl>
                            <Checkbox
                              checked={selectedStoreIds.includes(store.id)}
                              onCheckedChange={(checked) => {
                                const newStoreIds = checked
                                  ? [...selectedStoreIds, store.id]
                                  : selectedStoreIds.filter((id) => id !== store.id);
                                form.setValue('storeIds', newStoreIds, { shouldValidate: true });
                              }}
                            />
                          </FormControl>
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
            </ScrollArea>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Criando..." : "Criar Perfil"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}