import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { DocItem } from "@/types/documentation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ChevronRight, Folder } from "lucide-react";
import { cn } from "@/lib/utils";

interface FolderNodeProps {
  folder: DocItem;
  childrenMap: Map<string | null, DocItem[]>;
  level: number;
  currentFolderId: string | null;
  openFolders: Set<string>;
  setOpenFolders: React.Dispatch<React.SetStateAction<Set<string>>>;
}

function FolderNode({ folder, childrenMap, level, currentFolderId, openFolders, setOpenFolders }: FolderNodeProps) {
  const children = childrenMap.get(folder.id) || [];
  const isOpen = openFolders.has(folder.id);
  const isActive = currentFolderId === folder.id;

  const handleToggle = () => {
    setOpenFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(folder.id)) {
        newSet.delete(folder.id);
      } else {
        newSet.add(folder.id);
      }
      return newSet;
    });
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center rounded-md pr-2",
          isActive && "bg-accent text-accent-foreground"
        )}
        style={{ paddingLeft: `${level * 1.25}rem` }}
      >
        {children.length > 0 && (
          <Button variant="ghost" size="icon" onClick={handleToggle} className="h-8 w-8 shrink-0">
            <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
          </Button>
        )}
        <Link
          to={`/documentation?folderId=${folder.id}`}
          className={cn(
            "flex flex-1 items-center gap-2 py-2 text-sm font-medium hover:underline",
            children.length === 0 && "ml-8"
          )}
        >
          <Folder className="h-4 w-4" />
          {folder.name}
        </Link>
      </div>
      {isOpen && children.map(child => (
        <FolderNode
          key={child.id}
          folder={child}
          childrenMap={childrenMap}
          level={level + 1}
          currentFolderId={currentFolderId}
          openFolders={openFolders}
          setOpenFolders={setOpenFolders}
        />
      ))}
    </div>
  );
}

export function FolderTree() {
  const { items } = useDocumentation();
  const [searchParams] = useSearchParams();
  const currentFolderId = searchParams.get("folderId") || null;
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());

  const { rootFolders, childrenMap } = useMemo(() => {
    const accessibleFolders = items.filter(item => item.type === 'folder');
    const map = new Map<string | null, DocItem[]>();
    accessibleFolders.forEach(folder => {
      if (!map.has(folder.parentId)) {
        map.set(folder.parentId, []);
      }
      map.get(folder.parentId)!.push(folder);
    });
    return {
      rootFolders: map.get(null) || [],
      childrenMap: map,
    };
  }, [items]);

  // Auto-open parent folders of the current folder
  useEffect(() => {
    if (currentFolderId) {
      const path = new Set<string>();
      let current = items.find(i => i.id === currentFolderId);
      while (current && current.parentId) {
        path.add(current.parentId);
        current = items.find(i => i.id === current.parentId);
      }
      setOpenFolders(prev => new Set([...prev, ...path]));
    }
  }, [currentFolderId, items]);

  return (
    <ScrollArea className="h-full p-2">
      <div className="space-y-1">
        {rootFolders.map(folder => (
          <FolderNode
            key={folder.id}
            folder={folder}
            childrenMap={childrenMap}
            level={0}
            currentFolderId={currentFolderId}
            openFolders={openFolders}
            setOpenFolders={setOpenFolders}
          />
        ))}
      </div>
    </ScrollArea>
  );
}