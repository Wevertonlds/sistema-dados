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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { User } from "@/types/auth";
import { SelectUserForPermissionsModal } from "@/components/SelectUserForPermissionsModal";
import { EditUserModal } from "@/components/EditUserModal";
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

  const [isSelectUserModalOpen, setIsSelectUserModalOpen] = useState(false);
  const [selectedUserForEditing, setSelectedUserForEditing] = useState<User | null>(null);
  const [contextModule, setContextModule] = useState<Module | null>(null);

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

  const handleManagePermissionsClick = (module: Module) => {
    setContextModule(module);
    setIsSelectUserModalOpen(true);
  };

  const handleUserSelected = (userToEdit: User) => {
    setIsSelectUserModalOpen(false);
    setSelectedUserForEditing(userToEdit);
  };

  const handleCloseEditModal = () => {
    setSelectedUserForEditing(null);
    setContextModule(null);
  };
  
  // Ação de clique no nome do módulo (mantida para navegação)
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
                  <TableHead className="w-[50px]"></TableHead> {/* Coluna de Ações */}
                </TableRow>
              </TableHeader>
              <TableBody>
                {allModules.map((module) => {
                  const permissionKey = module.permissions[0]?.key;
                  const permissionDetails = PERMISSIONS.find(p => p.key === permissionKey);

                  return (
                    <TableRow
                      key={module.key}
                      // Permite o clique na linha para navegação
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleModuleClick(module.key)}
                    >
                      <TableCell className="font-medium">
                        <Link 
                            to={`/${module.key}`} 
                            className="text-primary hover:underline"
                            onClick={(e) => e.stopPropagation()} // Garante que o clique no link não acione o onClick da linha
                        >
                            {module.name}
                        </Link>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{module.description}</TableCell>
                      <TableCell>
                        {permissionDetails ? (
                          <div className="flex flex-wrap gap-2 items-center">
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
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => e.stopPropagation()} // IMPEDE A PROPAGAÇÃO DO CLIQUE PARA A LINHA
                            >
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent>
                            <DropdownMenuItem 
                                onSelect={() => handleManagePermissionsClick(module)}
                                // Não precisa de e.preventDefault() ou e.stopPropagation() aqui, pois onSelect já é um evento de alto nível
                            >
                              Gerenciar Permissões
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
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

      {contextModule && (
        <SelectUserForPermissionsModal
          open={isSelectUserModalOpen}
          onClose={() => {
            setIsSelectUserModalOpen(false);
            setContextModule(null);
          }}
          onSelectUser={handleUserSelected}
          moduleName={contextModule.name}
        />
      )}

      {selectedUserForEditing && (
        <EditUserModal
          user={selectedUserForEditing}
          open={!!selectedUserForEditing}
          onClose={handleCloseEditModal}
        />
      )}
    </>
  );
}