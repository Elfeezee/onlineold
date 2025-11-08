import { File, FileText, FileImage, FileSpreadsheet } from 'lucide-react';
import type { Document } from '@/lib/types';
import { cn } from '@/lib/utils';

export function FileIcon({ type, className }: { type: Document['type'], className?: string }) {
  const commonClass = cn("h-5 w-5 text-muted-foreground", className);
  switch (type) {
    case 'pdf':
      return <FileText className={cn(commonClass, "text-red-500")} />;
    case 'word':
      return <FileText className={cn(commonClass, "text-blue-500")} />;
    case 'image':
      return <FileImage className={cn(commonClass, "text-green-500")} />;
    case 'spreadsheet':
      return <FileSpreadsheet className={cn(commonClass, "text-emerald-500")} />;
    default:
      return <File className={commonClass} />;
  }
}
