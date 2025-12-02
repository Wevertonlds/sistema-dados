import { useState, useMemo, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useDocumentation } from "@/contexts/DocumentationContext";
import { DocItem } from "@/types/documentation";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ChevronRight, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { FileIcon } from "./FileIcon";

interface NodeProps {
  item: DocItem;
  childrenMap: Map<string | null, DocItem[]>;
  level: number;
  currentFolderId: string | null;
  openFolders: Set<string>;
  setOpenFolders: React.Dispatch<React.SetStateAction<Set<string>>>;
  onFolderSelect?: () => void; // Nova prop
}

function Node({ item, childrenMap, level, currentFolderId, openFolders, setOpenFolders, onFolderSelect }: NodeProps) {
  const isFolder = item.type === 'folder';
  const children = isFolder ? (childrenMap.get(item.id) || []) : [];
  const isOpen = openFolders.has(item.id);
  const isActive = currentFolderId === item.id;

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOpenFolders(prev => {
      const newSet = new Set(prev);
      if (newSet.has(item.id)) {
        newSet.delete(item.id);
      } else {
        newSet.add(item.id);
      }
      return newSet;
    });
  };

  const linkTo = isFolder ? `/documentation?folderId=${item.id}` : `/documentation?folderId=${item.parentId || ''}`;

  const handleLinkClick = () => {
    if (isFolder && onFolderSelect) {
      onFolderSelect();
    }
  };

  return (
    <div>
      <Link
        to={linkTo}
        onClick={handleLinkClick}
        className={cn(
          "flex items-center rounded-md pr-2 group",
          isActive && isFolder && "bg-accent text-accent-foreground"
        )}
        style={{ paddingLeft: `${level * 1.25}rem` }}
      >
        {isFolder && children.length > 0 && (
          <Button variant="ghost" size="icon" onClick={handleToggle} className="h-8 w-8 shrink-0">
            <ChevronRight className={cn("h-4 w-4 transition-transform", isOpen && "rotate-90")} />
          </Button>
        )}
        <div
          className={cn(
            "flex flex-1 items-center gap-2 py-2 text-sm font-medium group-hover:underline",
            isFolder && children.length === 0 && "ml-8",
            !isFolder && "ml-8"
          )}
        >
          <FileIcon item={item} className="h-4 w-4" />
          {item.name}
        </div>
      </Link>
      {isFolder && isOpen && children.map(child => (
        <Node
          key={child.id}
          item={child}
          childrenMap={childrenMap}
          level={level + 1}
          currentFolderId={currentFolderId}
          openFolders={openFolders}
          setOpenFolders={setOpenFolders}
          onFolderSelect={onFolderSelect}
        />
      ))}
    </div>
  );
}

interface FolderTreeProps {
  onFolderSelect?: () => void;
}

export function FolderTree({ onFolderSelect }: FolderTreeProps) {
  const { items } = useDocumentation();
  const [searchParams] = useSearchParams();
  const currentFolderId = searchParams.get("folderId") || null;
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState("");

  const { rootItems, childrenMap, allVisibleFolderIds } = useMemo(() => {
    const lowerCaseSearchTerm = searchTerm.toLowerCase().trim();
    
    if (!lowerCaseSearchTerm) {
      const folders = items.filter(item => item.type === 'folder');
      const map = new Map<string | null, DocItem[]>();
      folders.forEach(folder => {
        if (!map.has(folder.parentId)) {
          map.set(folder.parentId, []);
        }
        map.get(folder.parentId)!.push(folder);
      });
      return {
        rootItems: map.get(null) || [],
        childrenMap: map,
        allVisibleFolderIds: new Set(folders.map(f => f.id))
      };
    }

    const visibleItemIds = new Set<string>();
    const itemsById = new Map(items.map(item => [item.id, item]));

    items.forEach(item => {
      if (item.name.toLowerCase().includes(lowerCaseSearchTerm)) {
        visibleItemIds.add(item.id);
        let current = itemsById.get(item.parentId || '');
        while (current) {
          visibleItemIds.add(current.id);
          current = itemsById.get(current.parentId || '');
        }
      }
    });

    const visibleItems = items.filter(item => visibleItemIds.has(item.id));
    const map = new Map<string | null, DocItem[]>();
    const allFolderIds = new Set<string>();

    visibleItems.forEach(item => {
      if (item.type === 'folder') {
        allFolderIds.add(item.id);
      }
      if (!map.has(item.parentId)) {
        map.set(item.parentId, []);
      }
      map.get(item.parentId)!.push(item);
    });

    return {
      rootItems: map.get(null) || [],
      childrenMap: map,
      allVisibleFolderIds: allFolderIds
    };
  }, [items, searchTerm]);

  useEffect(() => {
    if (searchTerm) {
      setOpenFolders(allVisibleFolderIds);
    } else {
      if (currentFolderId) {
        const path = new Set<string>();
        let current = items.find(i => i.id === currentFolderId);
        while (current && current.parentId) {
          path.add(current.parentId);
          current = items.find(i => i.id === current.parentId);
        }
        setOpenFolders(prev => new Set([...Array.from(prev), ...Array.from(path)]));
      }
    }
  }, [currentFolderId, items, searchTerm, allVisibleFolderIds]);

  return (
    <div className="p-2 flex flex-col h-full">
      <div className="relative mb-2">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Buscar em documentos..."
          className="pl-8"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      <ScrollArea className="flex-1">
        <div className="space-y-1">
          {rootItems.map(item => (
            <Node
              key={item.id}
              item={item}
              childrenMap={childrenMap}
              level={0}
              currentFolderId={currentFolderId}
              openFolders={openFolders}
              setOpenFolders={setOpenFolders}
              onFolderSelect={onFolderSelect}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}