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
import { Plus, Trash2 } from "lucide-react";
import { Separator } from "./ui/separator";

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
const formSchema = z.object({
  ...Object.fromEntries(
    documentTypes.map(type => [
      type,
      z.custom<FileList>(val => val instanceof FileList, "Please select a file").optional()
    ])
  ),
  additionalFiles: z.array(z.object({
      file: z.custom<FileList>(val => val instanceof FileList && val.length > 0, "Please select a file or remove this field."),
      name: z.string().min(1, "Please provide a name for the additional document.")
  })).optional()
}).refine(data => {
    const hasStandardFile = Object.keys(data).some(key => {
        if (key !== 'additionalFiles') {
            const value = data[key as keyof typeof data];
            return value instanceof FileList && value.length > 0;
        }
        return false;
    });
    const hasAdditionalFile = data.additionalFiles && data.additionalFiles.length > 0;
    return hasStandardFile || hasAdditionalFile;
}, {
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
    defaultValues: {
      ...Object.fromEntries(documentTypes.map(type => [type, undefined])),
      additionalFiles: []
    }
  });

  const { fields, append, remove } = useFieldArray({
      control: form.control,
      name: "additionalFiles",
  });

  async function onSubmit(values: FormValues) {
    const uploadPromises: Promise<void>[] = [];

    // Process standard document types
    for (const docType of documentTypes) {
        const fileList = values[docType as DocumentTypeName];
        if (fileList && fileList.length > 0) {
            const formData = new FormData();
            formData.append("fileName", docType);
            formData.append(`file_0`, fileList[0]);
            uploadPromises.push(onUpload(formData));
        }
    }
    
    // Process additional files
    if (values.additionalFiles) {
        for (const additionalFile of values.additionalFiles) {
            if (additionalFile.file && additionalFile.file.length > 0 && additionalFile.name) {
                const formData = new FormData();
                formData.append("fileName", additionalFile.name);
                formData.append(`file_0`, additionalFile.file[0]);
                uploadPromises.push(onUpload(formData));
            }
        }
    }

    if (uploadPromises.length === 0) {
        form.setError(documentTypes[0], { type: "manual", message: "Please upload at least one document." });
        return;
    }

    await Promise.all(uploadPromises);
    setOpen(false);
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

          <Separator className="my-6" />

          <div>
             <h3 className="text-sm font-medium mb-2">Additional Documents</h3>
              {fields.map((field, index) => (
                  <div key={field.id} className="flex items-end gap-2 mb-4 p-3 border rounded-md relative">
                       <div className="grid gap-2 flex-1">
                          <FormField
                            control={form.control}
                            name={`additionalFiles.${index}.name`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Document Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Extra Photo" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                          />
                           <FormField
                            control={form.control}
                            name={`additionalFiles.${index}.file`}
                            render={({ field: { onChange, ...rest } }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">File</FormLabel>
                                    <FormControl>
                                        <Input type="file" onChange={(e) => onChange(e.target.files)} {...rest} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                          />
                       </div>
                       <Button
                           type="button"
                           variant="ghost"
                           size="icon"
                           className="text-destructive hover:bg-destructive/10"
                           onClick={() => remove(index)}
                       >
                           <Trash2 className="h-4 w-4" />
                       </Button>
                  </div>
              ))}
               <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => append({ name: "", file: new FileList() })}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Add More
                </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Uploading..." : "Upload All Files"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
