import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, Check, User } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { User as UserType } from "@/types/auth";
import { format } from "date-fns";

interface InviteCodeModalProps {
  open: boolean;
  onClose: () => void;
  targetUser: UserType | null;
}

export function InviteCodeModal({ open, onClose, targetUser }: InviteCodeModalProps) {
  const { generateInviteCode } = useAuth();
  const [code, setCode] = useState("");
  const [isCopied, setIsCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open && targetUser) {
      handleGenerateCode(targetUser.id);
    } else {
      setCode("");
    }
  }, [open, targetUser]);

  const handleGenerateCode = async (userId: string) => {
    setIsLoading(true);
    try {
      const newCode = await generateInviteCode(userId);
      setCode(newCode);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  if (!targetUser) return null;

  const onboardingLink = `${window.location.origin}/onboarding?code=${code}`;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Código de Convite para Ficha</DialogTitle>
          <DialogDescription>
            Gere e compartilhe este código com {targetUser.fullName} para que ele preencha a ficha de admissão.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="code">Código de Convite</Label>
            <div className="flex gap-2">
              <Input
                id="code"
                value={isLoading ? "Gerando..." : code}
                readOnly
                disabled={isLoading}
                className="font-mono text-lg text-center tracking-widest"
              />
              <Button onClick={handleCopy} disabled={!code || isLoading} size="icon">
                {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Link Direto</Label>
            <Input
                value={onboardingLink}
                readOnly
                className="text-xs"
            />
          </div>
          <p className="text-xs text-muted-foreground">
            O código é válido por 7 dias e só pode ser usado uma vez para iniciar o preenchimento.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}