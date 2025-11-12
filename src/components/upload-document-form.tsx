"use client";

import { z } from "zod";
import { useForm, useFieldArray } from "react-hook-form";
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
import { Plus, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const fileSchema = z.custom<FileList>().refine(files => files && files.length > 0, "A file is required.");

const formSchema = z.object({
  fileName: z.string().min(1, {
    message: "Please select a document type.",
  }),
  documents: z.array(z.object({ file: fileSchema })).min(1, "At least one document is required."),
});

const documentTypes = [
  "Land Title Document (C of O)",
  "Site Analysis Report (SAR)",
  "Complete Working Drawings",
  "Structural Drawing/Calculation/Supervision Letter",
  "Applicant's Identification (Voter's Card, etc.)",
  "Utility Receipt/Bill",
];

interface UploadDocumentFormProps {
  onUpload: (data: FormData) => Promise<void>;
  setOpen: (open: boolean) => void;
}

export function UploadDocumentForm({ onUpload, setOpen }: UploadDocumentFormProps) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fileName: "",
      documents: [{ file: undefined as any }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "documents",
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const formData = new FormData();
    formData.append("fileName", values.fileName);
    values.documents.forEach((doc, index) => {
      if (doc.file && doc.file[0]) {
        formData.append(`file_${index}`, doc.file[0]);
      }
    });
    
    await onUpload(formData);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
        <FormField
          control={form.control}
          name="fileName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Document Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a document type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {documentTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription>All uploaded files will be grouped under this document type.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="space-y-4">
          <FormLabel>Documents</FormLabel>
          {fields.map((item, index) => (
            <div key={item.id} className="flex items-center gap-2">
              <FormField
                control={form.control}
                name={`documents.${index}.file`}
                render={({ field: { onChange, value, ...rest } }) => (
                  <FormItem className="flex-grow">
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
              {fields.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => remove(index)}
                  className="shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                  <span className="sr-only">Remove file</span>
                </Button>
              )}
            </div>
          ))}
           <FormMessage>
            {form.formState.errors.documents?.root?.message}
           </FormMessage>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append({ file: undefined as any })}
            className="mt-2"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Another File
          </Button>
        </div>

        <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Uploading..." : "Upload"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
