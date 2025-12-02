import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { toast as sonnerToast } from "sonner";
import { ScrollArea } from "./ui/scroll-area";
import { POSITIONS } from "@/lib/hierarchy";
import { cn } from "@/lib/utils";
import { Position } from "@/types/auth";
import { Checkbox } from "./ui/checkbox";
import { Textarea } from "./ui/textarea";
import { Badge } from "./ui/badge";

const addEmployeeSchema = z.object({
  email: z.string().email("Email inválido."),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres."),
  fullName: z.string().min(3, "Nome completo é obrigatório."),
  position: z.nativeEnum(Object.fromEntries(POSITIONS.map(p => [p, p])) as Record<Position, Position>, {
    errorMap: () => ({ message: "Selecione um cargo válido." }),
  }),
  storeIds: z.array(z.string()).min(1, "Selecione pelo menos uma loja."),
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

type AddEmployeeFormValues = z.infer<typeof addEmployeeSchema>;

interface AddEmployeeModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddEmployeeModal({ open, onClose }: AddEmployeeModalProps) {
  const { createEmployee, stores } = useAuth();
  const [isCepLoading, setIsCepLoading] = useState(false);
  const [openStoreSelector, setOpenStoreSelector] = useState(false);

  const form = useForm<AddEmployeeFormValues>({
    resolver: zodResolver(addEmployeeSchema),
    defaultValues: {
      email: "",
      password: "",
      fullName: "",
      storeIds: [],
      salary: 0,
      workload: "", // Valor padrão
      address: { cep: "", street: "", number: "", complement: "", neighborhood: "", city: "", state: "" },
      emergencyContact: { name: "", phone: "" },
      healthInfo: { hasChronicDisease: false, diseaseDescription: "", isPcd: false, pcdDescription: "" },
    },
  });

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

  const onSubmit = async (data: AddEmployeeFormValues) => {
    try {
      await createEmployee(data);
      form.reset();
      onClose();
    } catch (error) {
      // O erro já é tratado no AuthContext com um toast
      console.error(error);
    }
  };

  const watchHealthInfo = form.watch("healthInfo");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xs sm:max-w-lg md:max-w-3xl lg:max-w-6xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Admitir Novo Colaborador</DialogTitle>
          <DialogDescription>
            Preencha os dados para criar o perfil do novo associado.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <ScrollArea className="flex-1 pr-6">
              <div className="space-y-6 py-4">
                {/* Informações de Acesso */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Informações de Acesso</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="email" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Corporativo</FormLabel>
                        <FormControl><Input type="email" placeholder="colaborador@empresa.com" {...field} /></FormControl>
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
                  </div>
                </section>

                {/* Informações Profissionais */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Informações Profissionais</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <FormField control={form.control} name="fullName" render={({ field }) => (
                      <FormItem className="md:col-span-2 lg:col-span-2">
                        <FormLabel>Nome Completo</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="position" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cargo</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl><SelectTrigger><SelectValue placeholder="Selecione o cargo" /></SelectTrigger></FormControl>
                          <SelectContent>
                            {POSITIONS.map(pos => <SelectItem key={pos} value={pos}>{pos}</SelectItem>)}
                          </SelectContent>
                        </Select>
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
                    <FormField control={form.control} name="storeIds" render={({ field }) => (
                      <FormItem className="md:col-span-2 lg:col-span-4">
                        <FormLabel>Loja(s)</FormLabel>
                        <Popover open={openStoreSelector} onOpenChange={setOpenStoreSelector}>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button variant="outline" role="combobox" className={cn("w-full justify-between h-auto", !field.value?.length && "text-muted-foreground")}>
                                <div className="flex gap-1 flex-wrap">
                                  {field.value?.length > 0 ? field.value.map(storeId => (<Badge variant="secondary" key={storeId}>{stores.find(s => s.id === storeId)?.name}</Badge>)) : "Selecione a(s) loja(s)"}
                                </div>
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                            <Command>
                              <CommandInput placeholder="Buscar loja..." />
                              <CommandList>
                                <CommandEmpty>Nenhuma loja encontrada.</CommandEmpty>
                                <CommandGroup>
                                  {stores.map((store) => (
                                    <CommandItem key={store.id} onSelect={() => {
                                      const currentIds = field.value || [];
                                      const updatedIds = currentIds.includes(store.id) ? currentIds.filter(id => id !== store.id) : [...currentIds, store.id];
                                      field.onChange(updatedIds);
                                    }}>
                                      <Check className={cn("mr-2 h-4 w-4", field.value?.includes(store.id) ? "opacity-100" : "opacity-0")} />
                                      {store.name}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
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
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="healthInfo.hasChronicDisease" render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>Possui alguma doença crônica?</FormLabel>
                        </div>
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="healthInfo.isPcd" render={({ field }) => (
                      <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                        <FormControl><Checkbox checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                        <div className="space-y-1 leading-none">
                          <FormLabel>É uma Pessoa com Deficiência (PCD)?</FormLabel>
                        </div>
                      </FormItem>
                    )} />
                  </div>
                  {watchHealthInfo?.hasChronicDisease && (
                    <FormField control={form.control} name="healthInfo.diseaseDescription" render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Descrição da Doença Crônica</FormLabel>
                        <FormControl><Textarea placeholder="Descreva a condição..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  )}
                  {watchHealthInfo?.isPcd && (
                    <FormField control={form.control} name="healthInfo.pcdDescription" render={({ field }) => (
                      <FormItem className="mt-4">
                        <FormLabel>Descrição da Deficiência (PCD)</FormLabel>
                        <FormControl><Textarea placeholder="Descreva a deficiência..." {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  )}
                </section>

                {/* Contato de Emergência */}
                <section>
                  <h3 className="text-lg font-medium mb-4 border-b pb-2">Contato de Emergência</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="emergencyContact.name" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome do Contato</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="emergencyContact.phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Telefone do Contato</FormLabel>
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
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Criando Perfil...</> : "Criar Perfil"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}