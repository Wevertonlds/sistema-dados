import { File, FileText, FileSpreadsheet, FileImage, Folder, FileArchive, FileAudio, FileVideo } from "lucide-react";
import { DocItem } from "@/types/documentation";

interface FileIconProps {
  item: DocItem;
  className?: string;
}

export function FileIcon({ item, className = "w-5 h-5" }: FileIconProps) {
  if (item.type === "folder") {
    return <Folder className={className} />;
  }

  const extension = item.fileType?.toLowerCase() || '';

  switch (extension) {
    case 'pdf':
      return <FileText className={className} />;
    case 'xlsx':
    case 'csv':
      return <FileSpreadsheet className={className} />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'gif':
    case 'svg':
      return <FileImage className={className} />;
    case 'zip':
    case 'rar':
      return <FileArchive className={className} />;
    case 'mp3':
    case 'wav':
      return <FileAudio className={className} />;
    case 'mp4':
    case 'mov':
      return <FileVideo className={className} />;
    default:
      return <File className={className} />;
  }
}