export type DocItemType = "folder" | "file";

export interface DocItem {
  id: string;
  name: string;
  type: DocItemType;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  // File-specific properties
  fileType?: string; // e.g., 'pdf', 'xlsx', 'docx'
  size?: number; // in bytes
}