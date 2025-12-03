import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { TrainingModule } from "@/types/hr";
import { useTraining } from "@/contexts/TrainingContext";

const moduleSchema = z.object({
  title: z.string().min(5, "O título deve ter pelo menos 5 caracteres."),
  description: z.string().min(10, "A descrição deve ter pelo menos 10 caracteres."),
  videoUrl: z.string().url("URL do vídeo inválida. Use o formato de embed do YouTube."),
  requiredScore: z.coerce.number().int().min(1, "Pontuação mínima deve ser positiva.").max(100, "Pontuação máxima é 100."),
  certificateTitle: z.string().min(5, "O título do certificado é obrigatório."),
});

type ModuleFormValues = z.infer<typeof moduleSchema>;

interface TrainingModuleFormModalProps {
  module: TrainingModule | null;
  open: boolean;
  onClose: () => void;
}

export function TrainingModuleFormModal({ module, open, onClose }: TrainingModuleFormModalProps) {
  const { modules } = useTraining(); // Apenas para forçar o refresh, a lógica de CRUD será simulada aqui.
  
  const form = useForm<ModuleFormValues>({
    resolver: zodResolver(moduleSchema),
    defaultValues: module || {
      title: "",
      description: "",
      videoUrl: "",
      requiredScore: 70,
      certificateTitle: "",
    },
  });

  useEffect(() => {
    form.reset(module || {
      title: "",
      description: "",
      videoUrl: "",
      requiredScore: 70,
      certificateTitle: "",
    });
  }, [module, form, open]);

  const onSubmit = (data: ModuleFormValues) => {
    // Simulação de CRUD no localStorage
    const STORAGE_KEY = "training_modules";
    const currentModules: TrainingModule[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    
    if (module) {
      // Edição
      const index = currentModules.findIndex(m => m.id === module.id);
      if (index !== -1) {
        currentModules[index] = { ...module, ...data };
      }
    } else {
      // Adição
      const newModule: TrainingModule = {
        id: Math.random().toString(36).substr(2, 9),
        ...data,
      };
      currentModules.push(newModule);
    }
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(currentModules));
    
    // Forçar o refresh do contexto (simulação)
    window.dispatchEvent(new Event('storage')); 
    
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{module ? "Editar Módulo" : "Adicionar Novo Módulo"}</DialogTitle>
          <DialogDescription>
            Defina o conteúdo, a prova e o certificado deste treinamento.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField control={form.control} name="title" render={({ field }) => (
              <FormItem>
                <FormLabel>Título do Módulo</FormLabel>
                <FormControl><Input {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="description" render={({ field }) => (
              <FormItem>
                <FormLabel>Descrição</FormLabel>
                <FormControl><Textarea {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="videoUrl" render={({ field }) => (
              <FormItem>
                <FormLabel>URL do Vídeo (Embed)</FormLabel>
                <FormControl><Input placeholder="https://www.youtube.com/embed/..." {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="requiredScore" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Pontuação Mínima (%)</FormLabel>
                    <FormControl><Input type="number" {...field} onChange={e => field.onChange(e.target.value ? parseInt(e.target.value) : 0)} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
                <FormField control={form.control} name="certificateTitle" render={({ field }) => (
                    <FormItem>
                    <FormLabel>Título do Certificado</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                    </FormItem>
                )} />
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit">Salvar Módulo</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}