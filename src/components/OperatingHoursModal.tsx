import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ScrollArea } from "./ui/scroll-area";
import { Store, OperatingHours } from "@/lib/stores";
import { useAuth } from "@/contexts/AuthContext";

const operatingHoursSchema = z.object({
  monday: z.string().min(1, "O horário é obrigatório."),
  tuesday: z.string().min(1, "O horário é obrigatório."),
  wednesday: z.string().min(1, "O horário é obrigatório."),
  thursday: z.string().min(1, "O horário é obrigatório."),
  friday: z.string().min(1, "O horário é obrigatório."),
  saturday: z.string().min(1, "O horário é obrigatório."),
  sunday: z.string().min(1, "O horário é obrigatório."),
});

type OperatingHoursFormValues = OperatingHours;

interface OperatingHoursModalProps {
  store: Store | null;
  open: boolean;
  onClose: () => void;
}

const DAYS_OF_WEEK: Array<keyof OperatingHours> = [
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"
];

const DAY_LABELS: Record<keyof OperatingHours, string> = {
    monday: "Segunda-feira",
    tuesday: "Terça-feira",
    wednesday: "Quarta-feira",
    thursday: "Quinta-feira",
    friday: "Sexta-feira",
    saturday: "Sábado",
    sunday: "Domingo",
};

export function OperatingHoursModal({ store, open, onClose }: OperatingHoursModalProps) {
  const { updateStore } = useAuth();
  
  const form = useForm<OperatingHoursFormValues>({
    resolver: zodResolver(operatingHoursSchema),
    defaultValues: store?.operatingHours || {
      monday: "", tuesday: "", wednesday: "", thursday: "", friday: "", saturday: "", sunday: "",
    },
  });

  useEffect(() => {
    if (store) {
      form.reset(store.operatingHours);
    }
  }, [store, form]);

  const onSubmit = async (data: OperatingHoursFormValues) => {
    if (!store) return;
    
    await updateStore(store.id, { operatingHours: data });
    onClose();
  };

  if (!store) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-xs sm:max-w-lg h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Horário de Funcionamento: {store.name}</DialogTitle>
          <DialogDescription>
            Defina o horário de abertura e fechamento para cada dia da semana.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4 py-4">
                {DAYS_OF_WEEK.map(day => (
                    <FormField key={day} control={form.control} name={day} render={({ field }) => (
                        <FormItem>
                            <FormLabel>{DAY_LABELS[day]}</FormLabel>
                            <FormControl>
                                <Input placeholder="Ex: 08:00 - 18:00 ou Fechado" {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )} />
                ))}
              </div>
            </ScrollArea>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit">Salvar Horários</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}