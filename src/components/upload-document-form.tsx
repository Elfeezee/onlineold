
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
import { useTransition } from "react";


const fileListSchema = z.any()
  .refine(files => typeof window === 'undefined' || (files instanceof FileList && files.length > 0), "File is required.");
  
const formSchema = z.object({
  groupName: z.string().min(3, "Group name must be at least 3 characters long."),
  files: z.array(z.object({
    file: fileListSchema,
  })).min(1, "Please upload at least one file."),
});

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
      groupName: "",
      files: [{ file: undefined }],
    },
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
      control: form.control,
      name: "files",
  });

  async function onSubmit(values: FormValues) {
    startTransition(async () => {
        const formData = new FormData();
        formData.append("fileName", values.groupName);
        values.files.forEach((fileItem, index) => {
            if (fileItem.file && fileItem.file.length > 0) {
                formData.append(`file_${index}`, fileItem.file[0]);
            }
        });
        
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
            name="groupName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>File Group Name</FormLabel>
                <FormControl>
                  <Input placeholder="e.g., Building Permit Application 2024" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div>
             <h3 className="text-sm font-medium mb-2 mt-4">Files</h3>
              {fields.map((field, index) => (
                  <div key={field.id} className="flex items-end gap-2 mb-4 p-3 border rounded-md relative">
                       <div className="grid gap-2 flex-1">
                           <FormField
                            control={form.control}
                            name={`files.${index}.file`}
                            render={({ field: { onChange, value, ...rest } }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">File {index + 1}</FormLabel>
                                    <FormControl>
                                        <Input type="file" onChange={(e) => onChange(e.target.files)} {...rest} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                          />
                       </div>
                        {fields.length > 1 && (
                           <Button
                               type="button"
                               variant="ghost"
                               size="icon"
                               className="text-destructive hover:bg-destructive/10"
                               onClick={() => remove(index)}
                           >
                               <Trash2 className="h-4 w-4" />
                           </Button>
                        )}
                  </div>
              ))}
               <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => append({ file: undefined })}
                >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Another File
                </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending || !form.formState.isValid}>
              {isPending ? "Uploading..." : "Upload All Files"}
            </Button>
        </div>
      </form>
    </Form>
  );
}
