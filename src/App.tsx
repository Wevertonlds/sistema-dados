import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { ChatProvider } from "@/contexts/ChatContext";
import { DocumentationProvider } from "@/contexts/DocumentationContext";
import { TrainingProvider } from "@/contexts/TrainingContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { ProtectedLayout } from "@/components/ProtectedLayout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";
import AuditLog from "./pages/AuditLog";
import Management from "./pages/Management";
import StoreManagement from "./pages/StoreManagement";
import SystemSettings from "./pages/SystemSettings";
import ModuleManagement from "./pages/ModuleManagement";
import Documentation from "./pages/Documentation";
import HumanResources from "./pages/HumanResources";
import AdmissionForm from "./pages/AdmissionForm";
import AdmissionReview from "./pages/AdmissionReview";
import TrainingManagement from "./pages/TrainingManagement";
import Onboarding from "./pages/Onboarding"; // Importando a nova página pública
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
                <TrainingProvider>
                  <Toaster />
                  <Sonner />
                  <BrowserRouter>
                    <Routes>
                      <Route path="/" element={<Login />} />
                      <Route path="/onboarding" element={<Onboarding />} /> {/* Nova Rota Pública */}
                      
                      {/* Rotas Protegidas com o novo Layout */}
                      <Route element={<ProtectedLayout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/audit-log" element={<AuditLog />} />
                        <Route path="/management" element={<Management />} />
                        <Route path="/store-management" element={<StoreManagement />} />
                        <Route path="/system-settings" element={<SystemSettings />} />
                        <Route path="/module-management" element={<ModuleManagement />} />
                        <Route path="/documentation" element={<Documentation />} />
                        <Route path="/hr" element={<HumanResources />} />
                        <Route path="/hr/new-admission" element={<AdmissionForm />} />
                        <Route path="/hr/review/:userId" element={<AdmissionReview />} />
                        <Route path="/training-management" element={<TrainingManagement />} />
                      </Route>

                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </BrowserRouter>
                  <ChatWindow />
                </TrainingProvider>
              </DocumentationProvider>
            </ChatProvider>
          </SettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;