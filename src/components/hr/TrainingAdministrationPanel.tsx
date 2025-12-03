import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTraining } from "@/contexts/TrainingContext";
import { TrainingModule } from "@/types/hr";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Edit, Trash2, GraduationCap, Video } from "lucide-react";
import { TrainingModuleFormModal } from "@/components/hr/TrainingModuleFormModal";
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

export function TrainingAdministrationPanel() {
  const { user } = useAuth();
  const { modules } = useTraining();
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<TrainingModule | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Simulação de deleção e refresh
  const handleDelete = (moduleId: string) => {
    const STORAGE_KEY = "training_modules";
    const currentModules: TrainingModule[] = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const updatedModules = currentModules.filter(m => m.id !== moduleId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedModules));
    setRefreshKey(prev => prev + 1); // Força o re-render
  };

  useEffect(() => {
    // Listener para forçar o refresh quando o modal salva (simulação)
    const handleStorageChange = () => {
        setRefreshKey(prev => prev + 1);
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('change', handleStorageChange);
  }, []);

  if (user?.position !== 'CEO') {
    return (
      <Card className="border-destructive/50 bg-destructive/5">
        <CardHeader>
          <CardTitle>Acesso Restrito</CardTitle>
          <CardDescription>Apenas o CEO pode gerenciar os módulos de treinamento.</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const handleOpenAdd = () => {
    setEditingModule(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (module: TrainingModule) => {
    setEditingModule(module);
    setIsModalOpen(true);
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <GraduationCap className="w-6 h-6" />
            Módulos de Capacitação
          </CardTitle>          
          <Button onClick={handleOpenAdd} className="gap-2">
            <Plus className="w-4 h-4" />
            Novo Módulo
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Módulo</TableHead>
                  <TableHead className="hidden sm:table-cell">Pontuação Mínima</TableHead>
                  <TableHead className="hidden lg:table-cell">Certificado</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {modules.length > 0 ? (
                  modules.map((module) => (
                    <TableRow key={module.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                            <Video className="w-4 h-4 text-primary" />
                            {module.title}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{module.description}</p>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">{module.requiredScore}%</TableCell>
                      <TableCell className="hidden lg:table-cell">{module.certificateTitle}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button variant="outline" size="icon" onClick={() => handleOpenEdit(module)}>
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
                                <AlertDialogTitle>Excluir Módulo?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta ação é irreversível e removerá o módulo "{module.title}" e todo o progresso associado dos usuários.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(module.id)}>
                                  Sim, Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                      Nenhum módulo de treinamento cadastrado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <TrainingModuleFormModal
        module={editingModule}
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}