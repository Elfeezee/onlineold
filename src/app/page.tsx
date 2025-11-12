"use client";

import { useState, useEffect, useMemo, useTransition, useCallback } from "react";
import { Plus, Search, Sparkles, Eye, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription, DialogClose } from "@/components/ui/dialog";
import type { Document, DocumentGroup } from "@/lib/types";
import { DocumentTable } from "@/components/document-table";
import { UploadDocumentForm } from "@/components/upload-document-form";
import { suggestRelevantDocuments } from "@/ai/flows/suggest-relevant-documents";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { getDocuments, uploadFiles, deleteDocumentGroup } from "./actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FileIcon } from "@/components/file-icon";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";


export default function DashboardPage() {
  const { toast } = useToast();
  const [documentGroups, setDocumentGroups] = useState<DocumentGroup[]>([]);
  const [isDocumentsLoading, setDocumentsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [pastAccessPatterns, setPastAccessPatterns] = useState<string[]>([]);
  const [suggestedDocuments, setSuggestedDocuments] = useState<string[]>([]);
  const [isSuggestionsLoading, startSuggestionsTransition] = useTransition();
  const [isUploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [groupToDelete, setGroupToDelete] = useState<DocumentGroup | null>(null);
  const [groupToView, setGroupToView] = useState<DocumentGroup | null>(null);

  useEffect(() => {
    async function loadDocuments() {
      setDocumentsLoading(true);
      const { documentGroups, error } = await getDocuments();
      if (error) {
        toast({
          variant: "destructive",
          title: "Failed to load documents",
          description: error,
        });
      } else {
        setDocumentGroups(documentGroups || []);
      }
      setDocumentsLoading(false);
    }
    loadDocuments();
  }, [toast]);
  

  useEffect(() => {
    if (searchQuery.length > 2) {
      startSuggestionsTransition(async () => {
        try {
          const result = await suggestRelevantDocuments({
            searchQuery,
            pastAccessPatterns: pastAccessPatterns.join(", "),
          });
          setSuggestedDocuments(result.suggestedDocuments);
        } catch (error) {
          console.error("AI suggestion error:", error);
        }
      });
    } else {
      setSuggestedDocuments([]);
    }
  }, [searchQuery, pastAccessPatterns]);

  const handleUpload = useCallback(async (formData: FormData) => {
    const result = await uploadFiles(formData);

    if (result.error) {
        toast({
            variant: "destructive",
            title: "Upload Failed",
            description: result.error,
        });
        return;
    }
    
    if (result.newGroup) {
      setDocumentGroups((prev) => {
          const existingGroupIndex = prev.findIndex(g => g.id === result.newGroup!.id);
          let newGroups = [...prev];
          if (existingGroupIndex > -1) {
              // This is a new version of an existing document, replace the old files.
              const updatedGroup = {
                  ...result.newGroup,
                   // For simplicity, we assume new uploads replace old ones if grouped.
                   // If versioning is needed, the logic would be different.
                   files: result.newGroup.files,
                   fileCount: result.newGroup.fileCount
              };
               newGroups[existingGroupIndex] = updatedGroup;
          } else {
              // Add new group
              newGroups.push(result.newGroup);
          }
          return newGroups.sort((a, b) => new Date(b.mostRecentUpload).getTime() - new Date(a.mostRecentUpload).getTime());
      });
      toast({
        title: "File Uploaded",
        description: `${result.newGroup.name} has been successfully uploaded.`,
      });
      // We don't close the dialog here, allowing for multiple uploads.
      // The form itself controls closing.
    }
  }, [toast]);
  
  const handleView = useCallback((group: DocumentGroup) => {
    setGroupToView(group);
    if (!pastAccessPatterns.includes(group.name)) {
      setPastAccessPatterns((prev) => [...prev, group.name]);
    }
  }, [pastAccessPatterns]);

  const handleDownload = useCallback((group: DocumentGroup) => {
     if (group.files.length === 0) {
        toast({
            variant: 'destructive',
            title: 'No files to download',
            description: 'This group has no files.'
        })
        return;
    }
    // In a real app, we might zip the files. For now, we'll download them one by one.
    toast({
        title: 'Starting Download',
        description: `Downloading ${group.fileCount} files...`
    })
    group.files.forEach(doc => {
        const link = document.createElement('a');
        link.href = doc.url;
        link.download = doc.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    })
  }, [toast]);

  const handleDeleteRequest = useCallback((group: DocumentGroup) => {
    setGroupToDelete(group);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!groupToDelete) return;

    const originalGroups = documentGroups;
    setDocumentGroups((prev) => prev.filter((g) => g.id !== groupToDelete.id));

    const result = await deleteDocumentGroup(groupToDelete);
    
    if (result.error) {
      setDocumentGroups(originalGroups);
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: result.error,
      });
    } else {
      toast({
        title: "Document Group Deleted",
        description: `"${groupToDelete.name}" has been permanently deleted.`,
      });
    }
    setGroupToDelete(null);
  }, [groupToDelete, documentGroups, toast]);

  const filteredDocumentGroups = useMemo(() => {
    if (!searchQuery) return documentGroups;
    return documentGroups.filter((group) =>
      group.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [documentGroups, searchQuery]);

  const handleIndividualFileDownload = useCallback((doc: Document) => {
    const link = document.createElement('a');
    link.href = doc.url;
    link.download = doc.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return (
    <>
      <div className="p-4 sm:p-6 lg:p-8 space-y-8">
        <header className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight font-headline">Dashboard</h1>
            <p className="text-muted-foreground">Manage, search, and upload your documents.</p>
          </div>
          <Dialog open={isUploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus />
                Upload Files
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Upload new documents</DialogTitle>
                <DialogDescription>Select the files for each required document type.</DialogDescription>
              </DialogHeader>
              <UploadDocumentForm onUpload={handleUpload} setOpen={setUploadDialogOpen} />
            </DialogContent>
          </Dialog>
        </header>

        <main className="space-y-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search for file groups by name..."
              className="pl-10 h-12 text-base"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {(isSuggestionsLoading || suggestedDocuments.length > 0) && (
            <div>
              <h3 className="flex items-center text-sm font-semibold text-muted-foreground mb-3">
                <Sparkles className="mr-2 h-4 w-4 text-accent" />
                AI Suggestions
              </h3>
              <div className="flex flex-wrap gap-2">
                {isSuggestionsLoading ? (
                  <>
                    <Skeleton className="h-7 w-32 rounded-full" />
                    <Skeleton className="h-7 w-40 rounded-full" />
                    <Skeleton className="h-7 w-28 rounded-full" />
                  </>
                ) : (
                  suggestedDocuments.map((suggestion, i) => (
                    <Badge
                      key={i}
                      variant="outline"
                      className="cursor-pointer hover:bg-accent/20 transition-colors text-sm py-1 px-3"
                      onClick={() => setSearchQuery(suggestion)}
                    >
                      {suggestion}
                    </Badge>
                  ))
                )}
              </div>
            </div>
          )}

          <Card>
            <CardContent className="p-0">
              <DocumentTable
                documentGroups={filteredDocumentGroups}
                onView={handleView}
                onDownload={handleDownload}
                onDelete={handleDeleteRequest}
                isLoading={isDocumentsLoading}
              />
            </CardContent>
          </Card>
        </main>
      </div>

      <AlertDialog open={!!groupToDelete} onOpenChange={(open) => !open && setGroupToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              file group <span className="font-semibold">{groupToDelete?.name}</span> and all its files.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setGroupToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!groupToView} onOpenChange={(open) => !open && setGroupToView(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Files in "{groupToView?.name}"</DialogTitle>
            <DialogDescription>
              Here are all the documents uploaded to this group.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
              <Card>
                  <CardContent className="p-0">
                      <Table>
                          <TableBody>
                              {groupToView?.files && groupToView.files.length > 0 ? (
                                  groupToView.files.map(doc => (
                                      <TableRow key={doc.id}>
                                          <TableCell>
                                              <div className="flex items-center gap-3">
                                                  <FileIcon type={doc.type} className="h-6 w-6" />
                                                  <span className="font-medium truncate">{doc.name}</span>
                                              </div>
                                          </TableCell>
                                           <TableCell className="text-muted-foreground">{doc.size}</TableCell>
                                          <TableCell className="text-right">
                                              <Button variant="ghost" size="icon" asChild>
                                                <a href={doc.url} target="_blank" rel="noopener noreferrer">
                                                  <Eye className="h-4 w-4" />
                                                  <span className="sr-only">View</span>
                                                </a>
                                              </Button>
                                              <Button variant="ghost" size="icon" onClick={() => handleIndividualFileDownload(doc)}>
                                                  <Download className="h-4 w-4" />
                                                  <span className="sr-only">Download</span>
                                              </Button>
                                          </TableCell>
                                      </TableRow>
                                  ))
                              ) : (
                                  <TableRow>
                                      <TableCell colSpan={3} className="h-24 text-center">No files in this group.</TableCell>
                                  </TableRow>
                              )}
                          </TableBody>
                      </Table>
                  </CardContent>
              </Card>
          </div>
          <DialogClose asChild>
              <Button type="button" variant="secondary">Close</Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
}
