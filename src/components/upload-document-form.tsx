
"use client";

import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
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
import { Plus, Trash2 } from "lucide-react";

const documentTypes = [
  "Building Permit",
  "Land title documents",
  "Site Analysis Report (SAR)",
  "Architectural Drawings",
  "Electrical Drawings",
  "Mechanical Drawings",
  "Structural Drawing/Supervision Letter",
  "Applicant's Identification (Voter's Card, etc.)",
  "Utility Receipt/Bill",
] as const;

// Zod schema for a single file input
const fileSchema = z
  .any()
  .refine(
    (files) => typeof window === 'undefined' || (files instanceof FileList && files.length > 0),
    "File is required."
  ).optional();

// Schema for additional files
const additionalFileSchema = z.object({
    name: z.string().min(1, "Document name is required."),
    file: z.any().refine(
        (files) => typeof window === 'undefined' || (files instanceof FileList && files.length > 0),
        "File is required."
    ),
});

// Create a dynamic schema based on the document types
const schemaObject = {
    fileNumber: z.string().min(1, "File number is required."),
    fileName: z.string().min(3, "File name must be at least 3 characters long."),
    applicantName: z.string().min(3, "Applicant name must be at least 3 characters long."),
    plotAddress: z.string().min(5, "Plot address must be at least 5 characters long."),
    ...documentTypes.reduce((acc, docType) => {
        acc[docType] = fileSchema;
        return acc;
    }, {} as Record<typeof documentTypes[number], z.ZodTypeAny>),
    additionalFiles: z.array(additionalFileSchema).optional(),
};

const formSchema = z.object(schemaObject).refine(
    (data) => {
        // Ensure at least one file is uploaded from either standard or additional fields
        const hasStandardFile = documentTypes.some(docType => data[docType] && data[docType].length > 0);
        const hasAdditionalFile = data.additionalFiles && data.additionalFiles.length > 0;
        return hasStandardFile || hasAdditionalFile;
    },
    {
        message: "Please upload at least one document.",
        path: [documentTypes[0]], // Show error on the first standard file input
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
      fileNumber: "",
      fileName: "",
      applicantName: "",
      plotAddress: "",
      additionalFiles: [],
    },
    mode: "onChange",
  });
    
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "additionalFiles",
  });


  async function onSubmit(values: FormValues) {
    startTransition(async () => {
        const formData = new FormData();
        formData.append("fileName", values.fileName);

        let fileIndex = 0;
        // Process standard document types
        for (const docType of documentTypes) {
            const fileList = values[docType];
            if (fileList && fileList.length > 0) {
                const file = fileList[0];
                formData.append(`file_${fileIndex}`, file, docType);
                fileIndex++;
            }
        }
        
        // Process additional files
        if (values.additionalFiles) {
            for (const additional of values.additionalFiles) {
                 const fileList = additional.file;
                 if (fileList && fileList.length > 0) {
                     const file = fileList[0];
                     formData.append(`file_${fileIndex}`, file, additional.name);
                     fileIndex++;
                 }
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
            name="fileNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File Number</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="fileName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File Name</FormLabel>
                <FormControl>
                  <Input {...field} />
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
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
           <FormField
            control={form.control}
            name="plotAddress"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Plot Address</FormLabel>
                <FormControl>
                  <Input {...field} />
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

          <div className="space-y-4 pt-4">
             <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium">Additional Documents</h3>
                <Button type="button" size="sm" variant="ghost" onClick={() => append({ name: '', file: undefined })}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add More
                </Button>
             </div>
              {fields.map((field, index) => (
                  <div key={field.id} className="p-3 border rounded-md space-y-2 relative">
                      <FormField
                          control={form.control}
                          name={`additionalFiles.${index}.name`}
                          render={({ field }) => (
                              <FormItem>
                                  <FormLabel className="text-xs">Document Name</FormLabel>
                                  <FormControl>
                                      <Input placeholder="e.g. Extra Photo" {...field} />
                                  </FormControl>
                                  <FormMessage />
                              </FormItem>
                          )}
                      />
                      <FormField
                          control={form.control}
                          name={`additionalFiles.${index}.file`}
                          render={({ field: { onChange, value, ...rest } }) => (
                              <FormItem>
                                  <FormLabel className="text-xs">File</FormLabel>
                                  <FormControl>
                                      <Input type="file" onChange={(e) => onChange(e.target.files)} {...rest} />
                                  </FormControl>
                                  <FormMessage />
                              </FormItem>
                          )}
                      />
                      <Button type="button" variant="ghost" size="icon" className="absolute top-1 right-1 h-6 w-6" onClick={() => remove(index)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                  </div>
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
