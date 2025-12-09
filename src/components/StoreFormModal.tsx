import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useAuth } from "@/contexts/AuthContext";
import { Store } from "@/lib/stores";
import { ScrollArea } from "./ui/scroll-area";

const storeSchema = z.object({
  name: z.string().min(3, "O nome deve ter pelo menos 3 caracteres."),
  cnpj: z.string().regex(/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/, "CNPJ inválido."),
  phone: z.string().min(10, "Telefone inválido."),
  email: z.string().email("Email inválido."),
  address: z.object({
    street: z.string().min(3, "Rua inválida."),
    city: z.string().min(2, "Cidade inválida."),
    state: z.string().length(2, "Estado deve ter 2 caracteres (UF)."),
    zip: z.string().regex(/^\d{5}-\d{3}$/, "CEP inválido."),
  }),
  employeeCount: z.coerce.number().int().positive("Número de funcionários deve ser positivo."),
});

type StoreFormValues = z.infer<typeof storeSchema>;

interface StoreFormModalProps {
  store: Store | null;
  open: boolean;
  onClose: () => void;
}

export function StoreFormModal({ store, open, onClose }: StoreFormModalProps) {
  const { addStore, updateStore } = useAuth();
  const form = useForm<StoreFormValues>({
    resolver: zodResolver(storeSchema),
    defaultValues: store || {
      name: "",
      cnpj: "",
      phone: "",
      email: "",
      address: { street: "", city: "", state: "", zip: "" },
      employeeCount: 0,
    },
  });

  useEffect(() => {
    form.reset(store || {
      name: "",
      cnpj: "",
      phone: "",
      email: "",
      address: { street: "", city: "", state: "", zip: "" },
      employeeCount: 0,
    });
  }, [store, form]);

  const onSubmit = async (data: StoreFormValues) => {
    if (store) {
      // Ao atualizar, garantimos que operatingHours não seja perdido
      await updateStore(store.id, data);
    } else {
      // Ao adicionar, o AuthContext adicionará o operatingHours padrão
      await addStore(data);
    }
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xs sm:max-w-lg md:max-w-3xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{store ? "Editar Loja" : "Adicionar Nova Loja"}</DialogTitle>
          <DialogDescription>
            Preencha as informações detalhadas da loja.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Loja</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="cnpj" render={({ field }) => (
                    <FormItem>
                      <FormLabel>CNPJ</FormLabel>
                      <FormControl><Input placeholder="00.000.000/0000-00" {...field} /></FormControl>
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
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl><Input type="email" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <h3 className="text-lg font-medium border-t pt-4">Endereço</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="address.street" render={({ field }) => (
                        <FormItem>
                        <FormLabel>Rua e Número</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                        </FormItem>
                    )} />
                    <FormField control={form.control} name="address.city" render={({ field }) => (
                        <FormItem>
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
                    <FormField control={form.control} name="address.zip" render={({ field }) => (
                        <FormItem>
                        <FormLabel>CEP</FormLabel>
                        <FormControl><Input placeholder="00000-000" {...field} /></FormControl>
                        <FormMessage />
                        </FormItem>
                    )} />
                </div>
                <FormField control={form.control} name="employeeCount" render={({ field }) => (
                    <FormItem className="border-t pt-4">
                      <FormLabel>Quantidade de Funcionários</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
              </div>
            </ScrollArea>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit">Salvar</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}