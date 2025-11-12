"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";

const documentTypes = [
  "Land Title Document (C of O)",
  "Site Analysis Report (SAR)",
  "Complete Working Drawings",
  "Structural Drawing/Calculation/Supervision Letter",
  "Applicant's Identification (Voter's Card, etc.)",
  "Utility Receipt/Bill",
] as const;

type DocumentTypeName = typeof documentTypes[number];

// Create a Zod schema dynamically from the document types array
const formSchema = z.object(
  Object.fromEntries(
    documentTypes.map(type => [
      type,
      z.custom<FileList>(val => val instanceof FileList, "Please select a file").optional()
    ])
  )
).refine(data => Object.values(data).some(file => file && file.length > 0), {
    message: "Please upload at least one document.",
    path: [documentTypes[0]], // Show error on the first field
});

type FormValues = z.infer<typeof formSchema>;

interface UploadDocumentFormProps {
  onUpload: (data: FormData) => Promise<void>;
  setOpen: (open: boolean) => void;
}

export function UploadDocumentForm({ onUpload, setOpen }: UploadDocumentFormProps) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: Object.fromEntries(documentTypes.map(type => [type, undefined]))
  });

  async function onSubmit(values: FormValues) {
    const uploadPromises: Promise<void>[] = [];

    for (const [docType, fileList] of Object.entries(values)) {
        if (fileList && fileList.length > 0) {
            const formData = new FormData();
            formData.append("fileName", docType);
            formData.append(`file_0`, fileList[0]);
            uploadPromises.push(onUpload(formData));
        }
    }

    if (uploadPromises.length === 0) {
        form.setError(documentTypes[0], { type: "manual", message: "Please upload at least one document." });
        return;
    }

    await Promise.all(uploadPromises);
    // The onUpload function handles individual toasts, and closes the dialog on its own.
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-4">
          {documentTypes.map((docType) => (
             <FormField
                key={docType}
                control={form.control}
                name={docType as DocumentTypeName}
                render={({ field: { onChange, value, ...rest } }) => (
                  <FormItem>
                    <FormLabel>{docType}</FormLabel>
                    <FormControl>
                      <Input
                        type="file"
                        onChange={(e) => onChange(e.target.files)}
                        {...rest}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
          ))}
        </div>
         <FormMessage>{form.formState.errors.root?.message}</FormMessage>

        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={form.formState.isSubmitting || !form.formState.isDirty}>
              {form.formState.isSubmitting ? "Uploading..." : "Upload Selected Files"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
