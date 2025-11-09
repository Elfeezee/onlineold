import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Eye, Download, Trash2, Folder, File } from "lucide-react"
import type { DocumentGroup } from "@/lib/types"
import { Skeleton } from "./ui/skeleton"
import { Badge } from "./ui/badge"

interface DocumentTableProps {
  documentGroups: DocumentGroup[];
  onView: (group: DocumentGroup) => void;
  onDownload: (group: DocumentGroup) => void;
  onDelete: (group: DocumentGroup) => void;
  isLoading: boolean;
}

export function DocumentTable({ documentGroups, onView, onDownload, onDelete, isLoading }: DocumentTableProps) {
  
  const renderSkeleton = () => {
    return Array.from({ length: 5 }).map((_, i) => (
      <TableRow key={i}>
        <TableCell>
          <div className="flex items-center gap-3">
            <Skeleton className="h-6 w-6" />
            <Skeleton className="h-4 w-48" />
          </div>
        </TableCell>
        <TableCell><Skeleton className="h-4 w-24" /></TableCell>
        <TableCell><Skeleton className="h-4 w-16" /></TableCell>
        <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
      </TableRow>
    ));
  };
  
  return (
    <div className="w-full">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[60%]">File Group Name</TableHead>
            <TableHead>Last Uploaded</TableHead>
            <TableHead>Files</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
             renderSkeleton()
          ) : documentGroups.length > 0 ? (
            documentGroups.map((group) => (
              <TableRow key={group.id}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-3">
                    <Folder className="h-6 w-6 text-primary" />
                    <span className="truncate">{group.name}</span>
                  </div>
                </TableCell>
                <TableCell>{group.mostRecentUpload}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{group.fileCount}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="h-8 w-8 p-0">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onView(group)}>
                        <Eye className="mr-2 h-4 w-4" /> View Files
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onDownload(group)} disabled={group.fileCount === 0}>
                        <Download className="mr-2 h-4 w-4" /> Download All
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => onDelete(group)} className="text-destructive focus:text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" /> Delete Group
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={4} className="h-24 text-center">
                No document groups found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
