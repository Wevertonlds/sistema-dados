import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { HistoryEntryType } from "@/types/hr";
import { useAuth } from "@/contexts/AuthContext";

const historyEntrySchema = z.object({
  date: z.string().min(1, "Data é obrigatória."),
  type: z.custom<HistoryEntryType>(val => typeof val === 'string' && ["Contratação", "Promoção", "Alteração Salarial", "Feedback", "Advertência", "Férias", "Desligamento", "Outro"].includes(val), {
    message: "Tipo de evento inválido.",
  }),
  description: z.string().min(10, "A descrição deve ter pelo menos 10 caracteres."),
});

type HistoryEntryFormValues = z.infer<typeof historyEntrySchema>;

interface AddHistoryEntryModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
}

const HISTORY_TYPES: HistoryEntryType[] = ["Contratação", "Promoção", "Alteração Salarial", "Feedback", "Advertência", "Férias", "Desligamento", "Outro"];

export function AddHistoryEntryModal({ open, onClose, userId }: AddHistoryEntryModalProps) {
  const { addEmploymentHistoryEntry } = useAuth();
  
  const form = useForm<HistoryEntryFormValues>({
    resolver: zodResolver(historyEntrySchema),
    defaultValues: {
      date: new Date().toISOString(),
      type: "Feedback",
      description: "",
    },
  });

  const onSubmit = async (data: HistoryEntryFormValues) => {
    await addEmploymentHistoryEntry(userId, {
      date: data.date,
      type: data.type,
      description: data.description,
    });
    form.reset();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Adicionar Registro de Histórico</DialogTitle>
          <DialogDescription>
            Registre um evento importante na trilha de capacitação do associado.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Evento</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o tipo..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {HISTORY_TYPES.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Data do Evento</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? format(new Date(field.value), "dd/MM/yyyy") : <span>Escolha uma data</span>}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value ? new Date(field.value) : undefined}
                        onSelect={(date) => field.onChange(date?.toISOString())}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição / Notas</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Detalhes sobre o evento..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Salvando..." : "Salvar Registro"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}