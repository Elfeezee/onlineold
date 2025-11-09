"use client";

import { useState, useEffect, useMemo, useTransition, useCallback } from "react";
import { Plus, Search, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { Document } from "@/lib/types";
import { DocumentTable } from "@/components/document-table";
import { UploadDocumentForm } from "@/components/upload-document-form";
import { suggestRelevantDocuments } from "@/ai/flows/suggest-relevant-documents";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent } from "@/components/ui/card";
import { uploadFiles, getDocuments, deleteDocument } from "./actions";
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

export default function DashboardPage() {
  const { toast } = useToast();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [isDocumentsLoading, setDocumentsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [pastAccessPatterns, setPastAccessPatterns] = useState<string[]>([]);
  const [suggestedDocuments, setSuggestedDocuments] = useState<string[]>([]);
  const [isSuggestionsLoading, startSuggestionsTransition] = useTransition();
  const [isUploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState<Document | null>(null);

  useEffect(() => {
    async function loadDocuments() {
      setDocumentsLoading(true);
      const { documents, error } = await getDocuments();
      if (error) {
        toast({
          variant: "destructive",
          title: "Failed to load documents",
          description: error,
        });
      } else {
        setDocuments(documents || []);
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
          // Do not show a toast for this, as it's a background helper feature.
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

    if (result.newDocs && result.newDocs.length > 0) {
      setDocuments((prev) => [...result.newDocs!, ...prev].sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()));
      toast({
        title: "Files Uploaded",
        description: `${result.newDocs.length} document(s) have been successfully uploaded.`,
      });
      setUploadDialogOpen(false);
    }
  }, [toast]);
  
  const handleView = useCallback((doc: Document) => {
    if (!pastAccessPatterns.includes(doc.name)) {
      setPastAccessPatterns((prev) => [...prev, doc.name]);
    }
    if (doc.url) {
      window.open(doc.url, '_blank');
    } else {
      toast({
        title: `Viewing ${doc.name}`,
        description: "In a real application, this would open the document viewer.",
      });
    }
  }, [pastAccessPatterns, toast]);

  const handleDownload = useCallback((doc: Document) => {
    if (doc.url) {
      const link = document.createElement('a');
      link.href = doc.url;
      link.download = doc.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      toast({
        title: `Downloading ${doc.name}`,
        description: "Your file download would start shortly.",
      });
    }
  }, [toast]);

  const handleDeleteRequest = useCallback((doc: Document) => {
    setDocToDelete(doc);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!docToDelete) return;

    const originalDocuments = documents;
    setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id));

    const result = await deleteDocument(docToDelete);
    
    if (result.error) {
      setDocuments(originalDocuments);
      toast({
        variant: "destructive",
        title: "Delete Failed",
        description: result.error,
      });
    } else {
      toast({
        title: "Document Deleted",
        description: `"${docToDelete.name}" has been permanently deleted.`,
      });
    }
    setDocToDelete(null);
  }, [docToDelete, documents, toast]);

  const filteredDocuments = useMemo(() => {
    if (!searchQuery) return documents;
    return documents.filter((doc) =>
      doc.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [documents, searchQuery]);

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
                Upload File
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Upload a new document</DialogTitle>
              </DialogHeader>
              <UploadDocumentForm onUpload={handleUpload} setOpen={setUploadDialogOpen} />
            </DialogContent>
          </Dialog>
        </header>

        <main className="space-y-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search for files by name..."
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
                documents={filteredDocuments}
                onView={handleView}
                onDownload={handleDownload}
                onDelete={handleDeleteRequest}
                isLoading={isDocumentsLoading}
              />
            </CardContent>
          </Card>
        </main>
      </div>

      <AlertDialog open={!!docToDelete} onOpenChange={(open) => !open && setDocToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              file <span className="font-semibold">{docToDelete?.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDocToDelete(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
