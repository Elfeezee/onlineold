
"use client";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useTransition } from "react";

const documentTypes = [
  "Land Title Document (C of O)",
  "Site Analysis Report (SAR)",
  "Complete Working Drawings",
  "Structural Drawing/Calculation/Supervision Letter",
  "Applicant's Identification (Voter's Card, etc.)",
  "Utility Receipt/Bill",
] as const;

// Create a dynamic schema based on the document types
const schemaObject = {
    fileName: z.string().min(3, "File name must be at least 3 characters long."),
    applicantName: z.string().min(3, "Applicant name must be at least 3 characters long."),
    ...documentTypes.reduce((acc, docType) => {
        acc[docType] = z
            .any()
            .refine(
                (files) => typeof window === 'undefined' || files instanceof FileList,
                "File is required."
            )
            .refine(
                (files) => typeof window === 'undefined' || files.length > 0,
                "File is required."
            ).optional();
        return acc;
    }, {} as Record<typeof documentTypes[number], z.ZodTypeAny>)
};

const formSchema = z.object(schemaObject).refine(
    (data) => {
        // Ensure at least one file is uploaded
        return documentTypes.some(docType => data[docType] && data[docType].length > 0);
    },
    {
        message: "Please upload at least one document.",
        path: [documentTypes[0]], // Show error on the first file input
    }
);


type FormValues = z.infer<typeof formSchema>;

interface UploadDocumentFormProps {
  onUpload: (data: FormData) => Promise<void>;
  setOpen: (open: boolean) => void;
}

export function UploadDocumentForm({ onUpload, setOpen }: UploadDocumentFormProps) {
  const [isPending, startTransition] = useTransition();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fileName: "",
      applicantName: "",
    },
    mode: "onChange",
  });

  async function onSubmit(values: FormValues) {
    startTransition(async () => {
        const formData = new FormData();
        formData.append("fileName", values.fileName);

        let fileIndex = 0;
        for (const docType of documentTypes) {
            const fileList = values[docType];
            if (fileList && fileList.length > 0) {
                const file = fileList[0];
                const newFileName = `${docType}`;
                formData.append(`file_${fileIndex}`, file, newFileName);
                fileIndex++;
            }
        }
        
        await onUpload(formData);
        
        setOpen(false);
        form.reset();
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-4">
           <FormField
            control={form.control}
            name="fileName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Building Permit 2024" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="applicantName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Applicant Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Kabir Rabiu" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-4 pt-4">
             <h3 className="text-sm font-medium">Required Documents</h3>
              {documentTypes.map((docType) => (
                  <FormField
                    key={docType}
                    control={form.control}
                    name={docType}
                    render={({ field: { onChange, value, ...rest } }) => (
                        <FormItem className="p-3 border rounded-md">
                            <FormLabel className="text-xs">{docType}</FormLabel>
                            <FormControl>
                                <Input type="file" onChange={(e) => onChange(e.target.files)} {...rest} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                  />
              ))}
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending || !form.formState.isValid}>
              {isPending ? "Uploading..." : "Upload Files"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
