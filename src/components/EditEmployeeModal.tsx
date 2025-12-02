import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { User } from "@/types/auth";
import { toast as sonnerToast } from "sonner";
import { ScrollArea } from "./ui/scroll-area";
import { Loader2 } from "lucide-react";

const employeeSchema = z.object({
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  phone: z.string().optional(),
  department: z.string().optional(),
  hireDate: z.string().optional(),
  salary: z.coerce.number().positive("O salário deve ser um número positivo.").optional().or(z.literal(0)),
  workload: z.string().optional(), // NOVO CAMPO
  address: z.object({
    cep: z.string().regex(/^\d{5}-\d{3}$/, "CEP inválido (formato: 00000-000).").optional().or(z.literal("")),
    street: z.string().optional(),
    number: z.string().optional(),
    complement: z.string().optional(),
    neighborhood: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
  }).optional(),
  emergencyContact: z.object({
    name: z.string().optional(),
    phone: z.string().optional(),
  }).optional(),
  healthInfo: z.object({
    hasChronicDisease: z.boolean().default(false),
    diseaseDescription: z.string().optional(),
    isPcd: z.boolean().default(false),
    pcdDescription: z.string().optional(),
  }).optional(),
});

type EmployeeFormValues = z.infer<typeof employeeSchema>;

interface EditEmployeeModalProps {
  employee: User;
  open: boolean;
  onClose: () => void;
}

export function EditEmployeeModal({ employee, open, onClose }: EditEmployeeModalProps) {
  const { updateUser } = useAuth();
  const [isCepLoading, setIsCepLoading] = useState(false);
  const form = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: employee,
  });

  useEffect(() => {
    form.reset({
      fullName: employee.fullName,
      phone: employee.phone || "",
      department: employee.department || "",
      hireDate: employee.hireDate || "",
      salary: employee.salary || 0,
      workload: employee.workload || "", // Inicializando o novo campo
      address: employee.address || { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
      emergencyContact: employee.emergencyContact || { name: "", phone: "" },
      healthInfo: employee.healthInfo || { hasChronicDisease: false, diseaseDescription: "", isPcd: false, pcdDescription: "" },
    });
  }, [employee, form]);

  const handleCepBlur = async (event: React.FocusEvent<HTMLInputElement>) => {
    const cep = event.target.value.replace(/\D/g, '');
    if (cep.length !== 8) return;

    setIsCepLoading(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await response.json();
      if (!data.erro) {
        form.setValue('address.street', data.logradouro, { shouldValidate: true });
        form.setValue('address.neighborhood', data.bairro, { shouldValidate: true });
        form.setValue('address.city', data.localidade, { shouldValidate: true });
        form.setValue('address.state', data.uf, { shouldValidate: true });
        sonnerToast.success("Endereço preenchido automaticamente.");
      } else {
        sonnerToast.error("CEP não encontrado.");
      }
    } catch (error) {
      sonnerToast.error("Erro ao buscar CEP.");
    } finally {
      setIsCepLoading(false);
    }
  };

  const onSubmit = async (data: EmployeeFormValues) => {
    await updateUser(employee.id, data);
    sonnerToast.success("Perfil do colaborador atualizado com sucesso.");
    onClose();
  };

  const watchHealthInfo = form.watch("healthInfo");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xs sm:max-w-lg md:max-w-3xl lg:max-w-6xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Editar Perfil de {employee.fullName}</DialogTitle>
          <DialogDescription>
            Atualize as informações profissionais e pessoais do colaborador.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <ScrollArea className="flex-1 pr-6">
              <div className="space-y-6 py-4">
                {/* Informações Pessoais e Profissionais */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Informações Gerais</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FormField control={form.control} name="fullName" render={({ field }) => (
                      <FormItem className="md:col-span-2 lg:col-span-2">
                        <FormLabel>Nome Completa</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone</FormLabel>
                        <FormControl><Input placeholder="(00) 00000-0000" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="department" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Departamento</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="hireDate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data de Contratação</FormLabel>
                        <FormControl><Input type="date" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="salary" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Salário (R$)</FormLabel>
                        <FormControl><Input type="number" placeholder="2500.00" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="workload" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Carga Horária</FormLabel>
                        <FormControl><Input placeholder="40h semanais" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                {/* Endereço */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Endereço</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FormField control={form.control} name="address.cep" render={({ field }) => (
                      <FormItem>
                        <FormLabel>CEP</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Input placeholder="00000-000" {...field} onBlur={handleCepBlur} />
                            {isCepLoading && <Loader2 className="absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin" />}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="address.street" render={({ field }) => (
                      <FormItem className="md:col-span-2 lg:col-span-3">
                        <FormLabel>Rua / Logradouro</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="address.number" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Número</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="address.complement" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Complemento</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="address.neighborhood" render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Bairro</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="address.city" render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Cidade</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="address.state" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Estado (UF)</FormLabel>
                        <FormControl><Input maxLength={2} {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                {/* Informações de Saúde */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Informações de Saúde</h3>
                  <div className="space-y-4">
                    <FormField control={form.control} name="healthInfo.hasChronicDisease" render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Possui alguma doença crônica?</FormLabel>
                        </div>
                      </FormItem>
                    )} />
                    {watchHealthInfo?.hasChronicDisease && (
                      <FormField control={form.control} name="healthInfo.diseaseDescription" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Qual?</FormLabel>
                          <FormControl><Textarea placeholder="Descreva a condição..." {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}
                    <FormField control={form.control} name="healthInfo.isPcd" render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>É uma Pessoa com Deficiência (PCD)?</FormLabel>
                        </div>
                      </FormItem>
                    )} />
                    {watchHealthInfo?.isPcd && (
                      <FormField control={form.control} name="healthInfo.pcdDescription" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Qual?</FormLabel>
                          <FormControl><Textarea placeholder="Descreva a deficiência..." {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}
                  </div>
                </section>

                {/* Contato de Emergência */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Contato de Emergência</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="emergencyContact.name" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="emergencyContact.phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>
              </div>
            </ScrollArea>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit">Salvar Alterações</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}