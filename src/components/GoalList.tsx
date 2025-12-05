import { useMemo } from "react";
import { Goal, GoalProgress } from "@/types/goals";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Edit, Trash2, Target, Clock, DollarSign, Users } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/contexts/AuthContext";
import { useGoals } from "@/contexts/GoalsContext";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface GoalListProps {
  goals: Goal[];
  goalProgress: GoalProgress[];
  onEdit: (goal: Goal) => void;
  canEdit: boolean;
}

const DIMENSION_LABELS: Record<Goal["dimension"], string> = {
    POSITION: "Cargo",
    STORE: "Loja",
    DEPARTMENT: "Departamento",
};

const TIMEFRAME_LABELS: Record<Goal["timeframe"], string> = {
    DAILY: "Diária",
    WEEKLY: "Semanal",
    MONTHLY: "Mensal",
    CUSTOM: "Customizada",
};

const TYPE_LABELS: Record<Goal["type"], { label: string, icon: React.ElementType }> = {
    BRUTA: { label: "Bruta (R$)", icon: DollarSign },
    LIQUIDA: { label: "Líquida (R$)", icon: DollarSign },
    CLIENTES: { label: "Qtd. Clientes", icon: Users },
    CUSTOM: { label: "Customizada", icon: Target },
};

export function GoalList({ goals, goalProgress, onEdit, canEdit }: GoalListProps) {
  const { deleteGoal } = useGoals();
  const { stores, positions } = useAuth();

  const goalsWithDetails = useMemo(() => {
    return goals.map(goal => {
      const progress = goalProgress.find(p => p.goalId === goal.id);
      const currentValue = progress?.currentValue || 0;
      const percentage = goal.value > 0 ? Math.min(100, (currentValue / goal.value) * 100) : 0;
      
      let targetName = goal.targetId;
      switch (goal.dimension) {
        case 'STORE':
          targetName = stores.find(s => s.id === goal.targetId)?.name || goal.targetId;
          break;
        case 'POSITION':
          targetName = positions.find(p => p === goal.targetId) || goal.targetId;
          break;
        case 'DEPARTMENT':
          // Department name is the targetId itself
          break;
      }

      return {
        ...goal,
        targetName,
        currentValue,
        percentage,
      };
    }).sort((a, b) => b.percentage - a.percentage);
  }, [goals, goalProgress, stores, positions]);

  const formatValue = (value: number, type: Goal["type"]) => {
    if (type === 'BRUTA' || type === 'LIQUIDA') {
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    }
    return value.toLocaleString('pt-BR');
  };

  return (
    <>
      {/* Desktop View */}
      <div className="rounded-md border overflow-x-auto hidden md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Meta</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Alvo</TableHead>
              <TableHead>Periodicidade</TableHead>
              <TableHead>Progresso</TableHead>
              {canEdit && <TableHead className="text-right">Ações</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {goalsWithDetails.length > 0 ? (
              goalsWithDetails.map((goal) => {
                const IconComponent = TYPE_LABELS[goal.type].icon; // Renomeando para começar com maiúscula
                return (
                <TableRow key={goal.id}>
                  <TableCell className="font-medium">{goal.name}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="gap-1">
                        <IconComponent className="w-3 h-3" />
                        {TYPE_LABELS[goal.type].label}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                        <span className="font-medium">{goal.targetName}</span>
                        <span className="text-muted-foreground block text-xs">({DIMENSION_LABELS[goal.dimension]})</span>
                    </div>
                  </TableCell>
                  <TableCell>{TIMEFRAME_LABELS[goal.timeframe]}</TableCell>
                  <TableCell className="w-[200px]">
                    <div className="space-y-1">
                        <Progress value={goal.percentage} className="h-2" />
                        <p className="text-xs text-muted-foreground">
                            {formatValue(goal.currentValue, goal.type)} / {formatValue(goal.value, goal.type)} ({Math.round(goal.percentage)}%)
                        </p>
                    </div>
                  </TableCell>
                  {canEdit && (
                    <TableCell className="text-right">
                      <div className="flex gap-2 justify-end">
                        <Button variant="outline" size="icon" onClick={() => onEdit(goal)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Excluir Meta?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Você tem certeza que deseja excluir a meta "{goal.name}"? Esta ação é irreversível.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancelar</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteGoal(goal.id)}>
                                Sim, Excluir
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              )})
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  Nenhuma meta cadastrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile View */}
      <div className="space-y-4 md:hidden">
        {goalsWithDetails.length > 0 ? (
          goalsWithDetails.map((goal) => {
            const IconComponent = TYPE_LABELS[goal.type].icon; // Renomeando para começar com maiúscula
            return (
            <Card key={goal.id}>
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                    <CardTitle className="text-base">{goal.name}</CardTitle>
                    <Badge variant="secondary" className="gap-1">
                        <IconComponent className="w-3 h-3" />
                        {TYPE_LABELS[goal.type].label}
                    </Badge>
                </div>
                <div className="text-sm text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {TIMEFRAME_LABELS[goal.timeframe]}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                    <p className="text-sm font-medium">Alvo:</p>
                    <p className="text-sm text-foreground">{goal.targetName} ({DIMENSION_LABELS[goal.dimension]})</p>
                </div>
                <div className="space-y-1">
                    <p className="text-sm font-medium">Progresso ({Math.round(goal.percentage)}%):</p>
                    <Progress value={goal.percentage} className="h-2" />
                    <p className="text-xs text-muted-foreground">
                        {formatValue(goal.currentValue, goal.type)} / {formatValue(goal.value, goal.type)}
                    </p>
                </div>
              </CardContent>
              {canEdit && (
                <CardFooter className="flex justify-end gap-2 pt-4 border-t">
                    <Button variant="outline" size="icon" onClick={() => onEdit(goal)}>
                        <Edit className="w-4 h-4" />
                    </Button>
                    <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="icon">
                                <Trash2 className="w-4 h-4" />
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Excluir Meta?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    Você tem certeza que deseja excluir a meta "{goal.name}"?
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => deleteGoal(goal.id)}>
                                    Sim, Excluir
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </CardFooter>
              )}
            </Card>
          )})
        ) : (
          <div className="text-center py-10 text-muted-foreground">
            Nenhuma meta cadastrada.
          </div>
        )}
      </div>
    </>
  );
}