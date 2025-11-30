import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Package, Key } from "lucide-react";
import { MODULES } from "@/lib/hierarchy";
import { PERMISSIONS, PermissionLevel } from "@/lib/permissions";

const PERMISSION_LABELS: Record<PermissionLevel, string> = {
    VIEW: "Ler",
    INSERT: "Inserir",
    EDIT: "Editar",
    DELETE: "Excluir",
    UPLOAD: "Upload",
    DOWNLOAD: "Download",
    FULL: "Completo",
};

export default function ModuleManagement() {
  const { user } = useAuth();

  if (!user?.canManageModules) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar esta página.
          </p>
          <Button asChild>
            <Link to="/dashboard">Voltar ao Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const allModules = Object.values(MODULES);

  return (
    <div className="min-h-screen bg-muted/40 p-4 sm:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Package className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold">Painel de Módulos</h1>
              <p className="text-muted-foreground">
                Visualize todos os módulos e permissões disponíveis no sistema.
              </p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm" className="gap-2">
            <Link to="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              Voltar ao Dashboard
            </Link>
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Catálogo de Módulos do Sistema</CardTitle>
            <CardDescription>
              Esta é a lista completa de todos os módulos que podem ser atribuídos aos usuários.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Módulo</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Permissões Disponíveis</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {allModules.map((module) => {
                    const permissionKey = module.permissions[0]?.key;
                    const permissionDetails = PERMISSIONS.find(p => p.key === permissionKey);

                    return (
                      <TableRow key={module.key}>
                        <TableCell className="font-medium">{module.name}</TableCell>
                        <TableCell className="text-muted-foreground">{module.description}</TableCell>
                        <TableCell>
                          {permissionDetails ? (
                            <div className="flex flex-wrap gap-2 items-center">
                                <Key className="w-4 h-4 text-muted-foreground" />
                                {permissionDetails.levels.map(level => (
                                    <Badge key={level} variant="outline">{PERMISSION_LABELS[level] || level}</Badge>
                                ))}
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">Nenhuma permissão configurada</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}