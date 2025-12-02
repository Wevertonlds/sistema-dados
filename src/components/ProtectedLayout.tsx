import { useEffect, useState } => {
    if (!isAuthenticated) {
      navigate("/");
      return;
    }

    if (user?.needsApproval) {
      setShowAccessModal(true);
    }
  }, [isAuthenticated, navigate, user]);

  // --- KPI Calculations ---
  const activeUsers = useMemo(() => allUsers.filter(u => u.isActive), [allUsers]);
  const totalActiveUsers = activeUsers.length;

  const onlineUsersCount = useMemo(() => {
    if (!user) return 0;
    return activeUsers.filter(u => getPresenceStatus(u.id) === 'online').length;
  }, [activeUsers, getPresenceStatus, user]);

  const totalPendingAccess = pendingRequests.length;
  
  const totalPendingDeletionCEO = user?.position === 'CEO' ? deletionRequests.length : 0;
  
  // Requester confirmation (if not CEO but can delete users)
  const totalPendingDeletionConfirm = user?.canDeleteUsers && user.position !== 'CEO' ? requestsToConfirm.length : 0;
  
  const totalPendingRequests = totalPendingAccess + totalPendingDeletionCEO + totalPendingDeletionConfirm;
  // ------------------------

  const modulesToShow = useMemo(() => {
    if (user?.position === 'CEO') {
      return Object.keys(MODULES) as ModuleKey[];
    }
    return Object.keys(user?.approvedModules || {}) as ModuleKey[];
  }, [user]);

  const filteredModules = useMemo(() => {
    if (!searchTerm) {
      return modulesToShow;
    }
    return modulesToShow.filter(key => {
      const module = MODULES[key];
      if (!module) return false;
      return module.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
             module.description.toLowerCase().includes(searchTerm.toLowerCase());
    });
  }, [modulesToShow, searchTerm]);

  const totalPages = Math.ceil(filteredModules.length / ITEMS_PER_PAGE);

  const paginatedModules = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return filteredModules.slice(startIndex, endIndex);
  }, [filteredModules, currentPage]);


  if (!user) return null;

  const hasVisibleModules = modulesToShow.length > 0;

  const userHierarchy = getHierarchyByPosition(user.position);
  const canApprove = user.canApproveUpToLevel ? user.canApproveUpToLevel > 0 : userHierarchy.canApproveUpToLevel > 0;

  return (
    <div className="grid min-h-screen w-full md:grid-cols-[220px_1fr] lg:grid-cols-[280px_1fr]">
      <Sidebar />
      <div className="flex flex-col">
        <header className="flex h-14 items-center gap-4 border-b bg-background px-4 lg:h-[60px] lg:px-6">
          <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="shrink-0 md:hidden">
                <Menu className="h-5 w-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="flex flex-col">
              <div className="flex h-16 items-center border-b px-4 -mx-6 bg-muted/40">
                <div className="flex items-center gap-3 w-full">
                  {settings.mascotUrl ? (
                    <img src={settings.mascotUrl} alt="Mascote" className="h-10 w-10 rounded-full object-cover shrink-0" />
                  ) : (
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center shrink-0">
                      <Shield className="w-6 h-6 text-primary-foreground" />
                    </div>
                  )}
                  <div className="flex-1 overflow-hidden">
                    <p className="text-sm font-semibold whitespace-nowrap overflow-hidden text-ellipsis">{user.fullName}</p>
                    <p className="text-xs text-muted-foreground">{user.position}</p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => { logout(); handleLinkClick(); }} className="shrink-0">
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <nav className="grid gap-1 text-lg font-medium mt-4">
                <MobileNavLink to="/dashboard" icon={Gauge} onLinkClick={handleLinkClick}>Dashboard</MobileNavLink>
                {canAccessDocumentation && <MobileNavLink to="/documentation" icon={Folder} onLinkClick={handleLinkClick}>Documentação</MobileNavLink>}
                {canAccessHR && <MobileNavLink to="/hr" icon={Users} onLinkClick={handleLinkClick}>Recursos Humanos</MobileNavLink>}
                {canManage && <MobileNavLink to="/management" icon={Settings} onLinkClick={handleLinkClick}>Gerenciamento</MobileNavLink>}
                {canManage && <MobileNavLink to="/store-management" icon={Store} onLinkClick={handleLinkClick}>Lojas</MobileNavLink>}
                {canManageModules && <MobileNavLink to="/module-management" icon={Package} onLinkClick={handleLinkClick}>Módulos</MobileNavLink>}
                <MobileNavLink to="/audit-log" icon={FileText} onLinkClick={handleLinkClick}>Logs de Auditoria</MobileNavLink>
                {user.position === 'CEO' && <MobileNavLink to="/system-settings" icon={Cog} onLinkClick={handleLinkClick}>Configurações</MobileNavLink>}
              </nav>
              <div className="mt-auto border-t pt-4 bg-muted/40 -mx-6 px-6 py-4">
                <div className="flex items-center gap-2 font-semibold text-sm text-muted-foreground">
                  <Shield className="h-5 w-5 text-primary" />
                  <span className="">{settings.systemName}</span>
                </div>
              </div>
            </SheetContent>
          </Sheet>
          <div className="w-full flex-1">
            {/* Pode adicionar um campo de busca global aqui se quiser */}
          </div>
          <div className="flex items-center gap-2">
            {user.canUseChat && <StartChatModal />}
            {user.canUseChat && <ChatButton />}
            {user.canViewSystemLogs && <NotificationBell pendingCount={totalPendingCount} />}
          </div>
        </header>
        <main className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6 bg-muted/40">
          <Outlet />
        </main>
      </div>
    </div>
  );
}