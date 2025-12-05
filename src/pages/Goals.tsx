import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useGoals } from "@/contexts/GoalsContext";
import { Goal } from "@/types/goals";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Target, Search } from "lucide-react";
import { GoalFormModal } from "@/components/GoalFormModal";
import { GoalList } from "@/components/GoalList";
import { Input } from "@/components/ui/input";

export default function Goals() {
  const { user, canUserPerformAction } = useAuth();
  const { goals, goalProgress } = useGoals();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Permissões
  const canView = user?.approvedModules.goals?.includes('VIEW') || user?.approvedModules.goals?.includes('FULL');
  const canInsert = user?.approvedModules.goals?.includes('INSERT') || user?.approvedModules.goals?.includes('FULL');
  const canEdit = user?.approvedModules.goals?.includes('EDIT') || user?.approvedModules.goals?.includes('FULL');

  const filteredGoals = useMemo(() => {
    if (!searchTerm) return goals;
    const lowerCaseSearch = searchTerm.toLowerCase();
    return goals.filter(goal => 
        goal.name.toLowerCase().includes(lowerCaseSearch) ||
        goal.targetId.toLowerCase().includes(lowerCaseSearch) ||
        goal.dimension.toLowerCase().includes(lowerCaseSearch)
    );
  }, [goals, searchTerm]);

  const handleOpenCreate = () => {
    setEditingGoal(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setIsModalOpen(true);
  };

  if (!canView) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para visualizar o módulo de Metas e Objetivos.
          </p>
          <Button asChild>
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Target className="w-6 h-6" />
            Metas e Objetivos
          </h1>
          <p className="text-muted-foreground">Acompanhe o desempenho e defina novos alvos.</p>
        </div>
        {canInsert && (
          <Button onClick={handleOpenCreate} className="gap-2">
            <Plus className="w-4 h-4" />
            Criar Nova Meta
          </Button>
        )}
      </div>
      
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
                <CardTitle>Metas Ativas</CardTitle>
                <CardDescription>
                    Lista de todas as metas cadastradas no sistema.
                </CardDescription>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar meta ou alvo..."
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="min-w-0">
          <GoalList 
            goals={filteredGoals} 
            goalProgress={goalProgress} 
            onEdit={handleOpenEdit} 
            canEdit={canEdit}
          />
        </CardContent>
      </Card>

      <GoalFormModal
        goal={editingGoal}
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}