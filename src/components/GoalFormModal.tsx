import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/contexts/AuthContext";
import { useGoals } from "@/contexts/GoalsContext";
import { Goal, GoalDimension, GoalTimeframe, GoalType } from "@/types/goals";
import { POSITIONS, HIERARCHY_LEVELS } from "@/lib/hierarchy";

// Função auxiliar para garantir que um valor seja um número
const toNumber = (value: any): number => {
  const num = Number(value);
  return isNaN(num) ? 0 : num;
};

// O schema agora valida a presença dos campos de cálculo condicionalmente
const goalSchema = z.object({
  name: z.string().min(3, "O nome é obrigatório."),
  
  // Campos de entrada
  grossValue: z.union([z.number(), z.string()]).optional().transform(val => val === '' || val === null || val === undefined ? undefined : Number(val)),
  netPercentage: z.union([z.number(), z.string()]).optional().transform(val => val === '' || val === null || val === undefined ? undefined : Number(val)),
  
  // O campo 'value' só é usado para CLIENTES/CUSTOM, mas é necessário no tipo Goal
  value: z.union([z.number(), z.string()]).optional().transform(val => val === '' || val === null || val === undefined ? undefined : Number(val)),
  
  type: z.enum(["BRUTA", "LIQUIDA", "CLIENTES", "CUSTOM"]),
  timeframe: z.enum(["DAILY", "WEEKLY", "MONTHLY", "CUSTOM"]),
  dimension: z.enum(["POSITION", "STORE", "DEPARTMENT"]),
  targetId: z.string().min(1, "O alvo da meta é obrigatório."),
  description: z.string().optional(),
}).superRefine((data, ctx) => {
    if (data.type === 'BRUTA') {
        if (toNumber(data.grossValue) <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "O valor bruto deve ser positivo.",
                path: ['grossValue'],
            });
        }
    } else if (data.type === 'LIQUIDA') {
        if (toNumber(data.grossValue) <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "O valor bruto é obrigatório para meta líquida.",
                path: ['grossValue'],
            });
        }
        if (toNumber(data.netPercentage) <= 0 || toNumber(data.netPercentage) > 100) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "O percentual líquido deve ser entre 1 e 100.",
                path: ['netPercentage'],
            });
        }
    } else if (data.type === 'CLIENTES' || data.type === 'CUSTOM') {
        if (toNumber(data.value) <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "O valor alvo deve ser positivo.",
                path: ['value'],
            });
        }
    }
});

type GoalFormValues = z.infer<typeof goalSchema>;

interface GoalFormModalProps {
  goal: Goal | null;
  open: boolean;
  onClose: () => void;
}

export function GoalFormModal({ goal, open, onClose }: GoalFormModalProps) {
  const { stores, positions } = useAuth();
  const { createGoal, updateGoal } = useGoals();
  
  const departments = useMemo(() => {
    const deptSet = new Set(HIERARCHY_LEVELS.map(h => h.department));
    return Array.from(deptSet).sort();
  }, []);

  const form = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: goal ? {
        ...goal,
        grossValue: goal.grossValue || 0,
        netPercentage: goal.netPercentage || 0,
        value: goal.value,
    } : {
      name: "",
      value: 0,
      grossValue: 0,
      netPercentage: 0,
      type: "BRUTA",
      timeframe: "MONTHLY",
      dimension: "POSITION",
      targetId: "",
      description: "",
    },
  });

  useEffect(() => {
    form.reset(goal ? {
        ...goal,
        grossValue: goal.grossValue || 0,
        netPercentage: goal.netPercentage || 0,
        value: goal.value,
    } : {
      name: "",
      value: 0,
      grossValue: 0,
      netPercentage: 0,
      type: "BRUTA",
      timeframe: "MONTHLY",
      dimension: "POSITION",
      targetId: "",
      description: "",
    });
  }, [goal, form]);

  const selectedDimension = form.watch('dimension');
  const selectedType = form.watch('type');
  
  // Observa os valores de entrada e converte para número de forma segura
  const rawGrossValue = form.watch('grossValue');
  const rawNetPercentage = form.watch('netPercentage');
  
  const grossValue = useMemo(() => toNumber(rawGrossValue), [rawGrossValue]);
  const netPercentage = useMemo(() => toNumber(rawNetPercentage), [rawNetPercentage]);

  // Lógica de Cálculo da Meta Líquida (apenas para exibição)
  const netValue = useMemo(() => {
    if (selectedType === 'LIQUIDA') {
      return grossValue * (netPercentage / 100);
    }
    return 0;
  }, [selectedType, grossValue, netPercentage]);


  const targetOptions = useMemo(() => {
    switch (selectedDimension) {
      case 'POSITION':
        return positions.map(p => ({ id: p, name: p }));
      case 'STORE':
        return stores.map(s => ({ id: s.id, name: s.name }));
      case 'DEPARTMENT':
        return departments.map(d => ({ id: d, name: d }));
      default:
        return [];
    }
  }, [selectedDimension, positions, stores, departments]);

  const onSubmit = async (data: GoalFormValues) => {
    let finalValue = 0;
    
    if (data.type === 'BRUTA') {
        finalValue = toNumber(data.grossValue);
    } else if (data.type === 'LIQUIDA') {
        // Calcula o valor líquido final
        finalValue = toNumber(data.grossValue) * (toNumber(data.netPercentage) / 100);
    } else {
        // Usa o valor preenchido diretamente para CLIENTES/CUSTOM
        finalValue = toNumber(data.value);
    }

    const finalData: Omit<Goal, 'id' | 'createdAt' | 'createdBy'> = {
        name: data.name,
        value: finalValue, // Valor final calculado/definido
        type: data.type,
        timeframe: data.timeframe,
        dimension: data.dimension,
        targetId: data.targetId,
        description: data.description,
        // Salva os campos de cálculo apenas se forem relevantes
        grossValue: isFinancialGoal ? toNumber(data.grossValue) : undefined,
        netPercentage: isNetGoal ? toNumber(data.netPercentage) : undefined,
    };

    if (goal) {
      await updateGoal(goal.id, finalData);
    } else {
      await createGoal(finalData);
    }
    onClose();
  };
  
  const isFinancialGoal = selectedType === 'BRUTA' || selectedType === 'LIQUIDA';
  const isNetGoal = selectedType === 'LIQUIDA';
  const isCustomValueGoal = selectedType === 'CLIENTES' || selectedType === 'CUSTOM';

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-xl md:max-w-3xl lg:max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{goal ? "Editar Meta" : "Criar Nova Meta"}</DialogTitle>
          <DialogDescription>
            Defina os parâmetros e o alvo desta meta de desempenho.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 pr-4">
              <div className="space-y-4 py-4">
                
                {/* Nome e Tipo */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nome da Meta</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="type" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Tipo de Meta</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecione o tipo" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="BRUTA">Meta Bruta (R$)</SelectItem>
                          <SelectItem value="LIQUIDA">Meta Líquida (R$)</SelectItem>
                          <SelectItem value="CLIENTES">Qtd. Clientes</SelectItem>
                          <SelectItem value="CUSTOM">Outro (Customizado)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                
                {/* Campos Financeiros (Bruta/Líquida) */}
                {isFinancialGoal && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                        <FormField control={form.control} name="grossValue" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Valor da Meta Bruta (R$)</FormLabel>
                                <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        
                        {isNetGoal && (
                            <FormField control={form.control} name="netPercentage" render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Percentual Líquido (%)</FormLabel>
                                    <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                                    <FormMessage />
                                </FormItem>
                            )} />
                        )}
                        
                        <FormItem>
                            <FormLabel>{isNetGoal ? "Meta Líquida Calculada (R$)" : "Valor Final da Meta (R$)"}</FormLabel>
                            <FormControl>
                                <Input 
                                    value={isNetGoal ? netValue.toFixed(2) : grossValue.toFixed(2)} 
                                    disabled 
                                    className="font-bold bg-muted"
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    </div>
                )}
                
                {/* Campo de Valor Customizado (Clientes/Custom) */}
                {isCustomValueGoal && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
                        <FormField control={form.control} name="value" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Valor Alvo ({selectedType === 'CLIENTES' ? 'Qtd. Clientes' : 'Custom'})</FormLabel>
                                <FormControl><Input type="number" step="1" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <div />
                    </div>
                )}

                {/* Periodicidade, Dimensão e Alvo */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t pt-4">
                  <FormField control={form.control} name="timeframe" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Periodicidade</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecione a periodicidade" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="DAILY">Diária</SelectItem>
                          <SelectItem value="WEEKLY">Semanal</SelectItem>
                          <SelectItem value="MONTHLY">Mensal</SelectItem>
                          <SelectItem value="CUSTOM">Outra</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="dimension" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Dimensão da Meta</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Selecione a dimensão" /></SelectTrigger></FormControl>
                        <SelectContent>
                          <SelectItem value="POSITION">Por Cargo</SelectItem>
                          <SelectItem value="STORE">Por Loja</SelectItem>
                          <SelectItem value="DEPARTMENT">Por Departamento</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="targetId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Alvo Específico</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder={`Selecione o alvo (${selectedDimension})`} /></SelectTrigger></FormControl>
                        <SelectContent>
                          {targetOptions.map(option => (
                            <SelectItem key={option.id} value={option.id}>
                              {option.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>

                {/* Descrição */}
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Descrição (Opcional)</FormLabel>
                    <FormControl><Textarea {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                
              </div>
            </ScrollArea>
            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Salvando..." : "Salvar Meta"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}