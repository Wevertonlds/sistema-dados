import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { ChatProvider } from "@/contexts/ChatContext";
import { DocumentationProvider } from "@/contexts/DocumentationContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ProtectedLayout } from "@/components/ProtectedLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import Management from "./pages/Management";
import StoreManagement from "./pages/StoreManagement";
import SystemSettings from "./pages/SystemSettings";
import ModuleManagement from "./pages/ModuleManagement";
import Documentation from "./pages/Documentation";
import Onboarding from "./pages/Onboarding";
import HRManagement from "./pages/HRManagement"; // Importando a nova página
import { ChatWindow } from "@/components/ChatWindow";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <AuthProvider>
          <SettingsProvider>
            <ChatProvider>
              <DocumentationProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <Routes>
                      <Route path="/" element={<Login />} />
                      <Route path="/onboarding" element={<Onboarding />} />
                      
                      {/* Rotas Protegidas com o novo Layout */}
                      <Route element={<ProtectedLayout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/management" element={<Management />} />
                        <Route path="/store-management" element={<StoreManagement />} />
                        <Route path="/system-settings" element={<SystemSettings />} />
                        <Route path="/module-management" element={<ModuleManagement />} />
                        <Route path="/documentation" element={<Documentation />} />
                        <Route path="/hr" element={<HRManagement />} /> {/* Nova Rota */}
                      </Route>

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </BrowserRouter>
                  <ChatWindow />
              </DocumentationProvider>
            </ChatProvider>
          </SettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;