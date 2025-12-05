import { useState, useMemo } from "react";
import { DocItem } from "@/types/documentation";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, Copy, Check } from "lucide-react";
import { toast as sonnerToast } from "sonner";

interface ShareLinkModalProps {
  item: DocItem | null;
  open: boolean;
  onClose: () => void;
}

export function ShareLinkModal({ item, open, onClose }: ShareLinkModalProps) {
  const [copied, setCopied] = useState(false);

  const shareLink = useMemo(() => {
    if (!item) return "";
    // Simula um link de compartilhamento único
    const baseUrl = window.location.origin;
    return `${baseUrl}/share/${item.id}-${item.name.replace(/\s/g, '_').toLowerCase()}`;
  }, [item]);

  const handleCopy = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    sonnerToast.success("Link copiado!", {
        description: "O link de compartilhamento foi copiado para a área de transferência.",
    });
    setTimeout(() => setCopied(false), 2000);
  };

  if (!item) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link className="w-5 h-5" />
            Compartilhar Link
          </DialogTitle>
          <DialogDescription>
            Gere um link de acesso direto para "{item.name}".
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="link">Link de Visualização</Label>
            <div className="flex items-center space-x-2">
              <Input
                id="link"
                defaultValue={shareLink}
                readOnly
                className="truncate"
              />
              <Button type="button" size="icon" onClick={handleCopy}>
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Este link permite que qualquer usuário com permissão de visualização acesse o item diretamente.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}