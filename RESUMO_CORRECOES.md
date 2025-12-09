# Permissões e Seleção de Usuários - Resumo das Correções

Realizei as correções solicitadas para resolver os problemas de visibilidade de módulos aprovados e seleção de usuários pelo CEO.

## O Que Foi Feito

### 1. Sincronização de Permissões (`AuthContext.tsx`)
-   **Problema:** O usuário precisava sair e entrar novamente (ou esperar muito tempo) para ver novos módulos aprovados, pois o sistema não atualizava as permissões do usuário logado automaticamente.
-   **Solução:** Adicionei uma lógica no carregamento de dados (`loadData`) para verificar periodicamente se houve mudança nas permissões do usuário atual. Se houver, o sistema atualiza o usuário sem necessidade de relogin.

### 2. Painel de Usuários (`UserManagementPanel.tsx`)
-   **Problema:** O CEO não conseguia ver ou selecionar outros usuários com cargo 'CEO' na lista de gerenciamento.
-   **Solução:** Ajustei o filtro da lista para permitir que, se você for CEO, possa ver todos os usuários, incluindo outros CEOs.

### 3. Modal de Seleção de Permissões (`SelectUserForPermissionsModal.tsx`)
-   **Problema:** O modal de permissões excluía o próprio usuário da lista, impedindo que o CEO gerenciasse suas próprias permissões ou visse a lista completa "do banco".
-   **Solução:** Se o usuário logado for CEO, a lista agora mostra *todos* os usuários, sem exceções.

## Como Testar

1.  **Testar Aprovação de Módulo:**
    -   Abra duas abas/navegadores.
    -   **Usuario Comum:** Solicite acesso a um módulo.
    -   **CEO:** Aprove a solicitação.
    -   **Usuario Comum:** Aguarde alguns instantes (o sistema verifica a cada minuto) ou recarregue a página. O módulo deve aparecer liberado automaticamente.

2.  **Testar Seleção de Usuários:**
    -   Entre como **CEO**.
    -   Vá em "Gerenciar Usuários" ou em "Permissões".
    -   Verifique se a lista exibe todos os usuários cadastrados no banco, incluindo você mesmo e outros diretores/CEOs.

## Alterações de Código

Abaixo estão os trechos exatos que foram alterados.

### `src/contexts/AuthContext.tsx`
Foi adicionada a lógica de sincronização dentro do bloco `try-catch` do `loadData` para a busca de usuários:

```typescript
// ... dentro de loadData -> busca de usuários
const users = data.map(mapDbUserToAppUser);
setAllUsers(users);
localStorage.setItem(CACHE_KEYS.USERS, JSON.stringify(users));

// Sync current user if data changed
if (user) {
  const updatedCurrentUser = users.find(u => u.id === user.id);
  if (updatedCurrentUser) {
     // Compare critical fields to avoid unnecessary re-renders loop
     if (JSON.stringify(updatedCurrentUser.approvedModules) !== JSON.stringify(user.approvedModules) || 
         updatedCurrentUser.isActive !== user.isActive ||
         updatedCurrentUser.position !== user.position) {
       console.log("Syncing current user data from DB...");
       setUser(updatedCurrentUser);
       localStorage.setItem(CACHE_KEYS.CURRENT_USER, JSON.stringify(updatedCurrentUser));
     }
  }
}
```

### `src/components/UserManagementPanel.tsx`
O filtro da lista de usuários foi relaxado para o CEO:

```typescript
// Antes: const usersToList = allUsers.filter(u => u.id !== currentUser?.id && u.position !== 'CEO');

// Depois:
const usersToList = allUsers.filter(u => u.id !== currentUser?.id && (currentUser?.position === 'CEO' || u.position !== 'CEO'));
```

### `src/components/SelectUserForPermissionsModal.tsx`
A lista de seleção de permissões agora permite visualizar todos se for CEO:

```typescript
// Antes: const usersToList = allUsers.filter(u => u.id !== currentUser?.id);

// Depois:
const usersToList = currentUser?.position === 'CEO' ? allUsers : allUsers.filter(u => u.id !== currentUser?.id);
```
