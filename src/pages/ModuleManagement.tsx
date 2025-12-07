import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Package, Key, MoreVertical } from "lucide-react";
import { MODULES, Module } from "@/lib/hierarchy";
import { PERMISSIONS, PermissionLevel } from "@/lib/permissions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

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
  const navigate = useNavigate();

  // Removendo estados de modal e seleção de usuário, pois a navegação será direta.
  // const [isSelectUserModalOpen, setIsSelectUserModalOpen] = useState(false);
  // const [selectedUserForEditing, setSelectedUserForEditing] = useState<User | null>(null);
  // const [contextModule, setContextModule] = useState<Module | null>(null);

  const isCEO = user?.position === 'CEO';

  if (!isCEO) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted p-4">
        <div className="text-center">
          <h1 className="mb-4 text-2xl font-bold">Acesso Negado</h1>
          <p className="mb-4 text-muted-foreground">
            Você não tem permissão para acessar esta página.
          </p>
        </div>
      </div>
    );
  }

  const allModules = Object.values(MODULES);
  
  // Ação de clique no nome do módulo
  const handleModuleClick = (moduleKey: string) => {
      navigate(`/${moduleKey}`);
  };

  const renderModuleCatalog = () => (
    <Card className="border-0 shadow-none">
        <CardHeader>
          <CardTitle>Catálogo de Módulos do Sistema</CardTitle>
          <CardDescription>
            Esta é a lista completa de todos os módulos que podem ser atribuídos aos usuários.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Módulo</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="min-w-[300px]">Permissões Disponíveis</TableHead>
                  {/* Removendo a coluna de Ações/Menu de 3 pontos */}
                </TableRow>
              </TableHeader>
              <TableBody>
                {allModules.map((module) => {
                  const permissionKey = module.permissions[0]?.key;
                  const permissionDetails = PERMISSIONS.find(p => p.key === permissionKey);

                  return (
                    <TableRow
                      key={module.key}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleModuleClick(module.key)}
                    >
                      <TableCell className="font-medium">
                        <Link to={`/${module.key}`} className="text-primary hover:underline">
                            {module.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{module.description}</TableCell>
                      <TableCell>
                        {permissionDetails ? (
                          <div className="flex flex-wrap gap-2 items-center">
                              {/* Usando Key para representar as permissões, como na imagem */}
                              <Key className="w-4 h-4 text-muted-foreground shrink-0" />
                              {permissionDetails.levels.map(level => (
                                  <Badge key={level} variant="outline" className="cursor-default">
                                      {PERMISSION_LABELS[level] || level}
                                  </Badge>
                              ))}
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">Nenhuma permissão configurada</span>
                        )}
                      </TableCell>
                      {/* Removendo a célula de Ações */}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
    </Card>
  );

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Gerenciamento de Módulos</h1>
        <p className="text-muted-foreground">Gerencie o catálogo de módulos e as permissões de acesso dos usuários.</p>
      </div>
      <Tabs defaultValue="catalog">
        <TabsList className="grid w-full grid-cols-1 md:w-auto md:grid-cols-1 h-auto">
          <TabsTrigger value="catalog" className="gap-2">
            <Package className="w-4 h-4" />
            Catálogo de Módulos
          </TabsTrigger>
        </TabsList>
        <TabsContent value="catalog" className="mt-4">
          {renderModuleCatalog()}
        </TabsContent>
      </Tabs>

      {/* Removendo modais de gerenciamento de permissões */}
    </>
  );
}