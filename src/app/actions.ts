'use server';

import { writeFile, mkdir, readdir, stat, unlink } from 'fs/promises';
import path from 'path';
import type { Document } from '@/lib/types';

function getFileType(fileName: string): Document['type'] {
  const extension = path.extname(fileName).toLowerCase();
  if (extension === '.pdf') return 'pdf';
  if (['.doc', '.docx'].includes(extension)) return 'word';
  if (['.jpg', '.jpeg', '.png', '.gif', '.svg'].includes(extension)) return 'image';
  if (['.xls', '.xlsx', '.csv'].includes(extension)) return 'spreadsheet';
  return 'other';
}

export async function getDocuments(): Promise<{ documents?: Document[], error?: string }> {
  const uploadDir = path.join(process.cwd(), 'public/uploads');
  try {
    // Ensure the directory exists, or we get an error on first run
    await mkdir(uploadDir, { recursive: true });

    const fileNames = await readdir(uploadDir);
    const documents: Document[] = [];
    for (const name of fileNames) {
      const filePath = path.join(uploadDir, name);
      try {
        const stats = await stat(filePath);
        documents.push({
            id: name,
            name: name,
            type: getFileType(name),
            uploadDate: stats.mtime.toISOString().split("T")[0],
            size: `${(stats.size / 1024 / 1024).toFixed(2)} MB`,
            url: `/uploads/${encodeURIComponent(name)}`,
        });
      } catch (statError) {
        console.warn(`Could not stat file ${name}, skipping. Error: ${statError}`)
      }
    }
    return { documents: documents.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()) };
  } catch (error) {
    console.error('Error reading documents:', error);
    return { error: 'Could not load documents.' };
  }
}

export async function uploadFiles(formData: FormData) {
  const fileName = formData.get('fileName') as string;
  const files: File[] = [];
  
  for (const [key, value] of formData.entries()) {
    if (key.startsWith('file_')) {
      files.push(value as File);
    }
  }

  if (files.length === 0) {
    return { error: 'No files uploaded.' };
  }

  const uploadDir = path.join(process.cwd(), 'public/uploads');

  try {
    await mkdir(uploadDir, { recursive: true });
  } catch (error: any) {
    if (error.code !== 'EEXIST') {
      console.error('Error creating upload directory:', error);
      return { error: 'Could not create upload directory.' };
    }
  }
  
  const newDocs: Document[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const fileExtension = path.extname(file.name);
    const docName = files.length > 1
      ? `${fileName} (${i + 1})${fileExtension}`
      : `${fileName}${fileExtension}`;

    const filePath = path.join(uploadDir, docName);

    try {
      await writeFile(filePath, buffer);
      
      const stats = await stat(filePath);
      const newDoc: Document = {
        id: `${Date.now()}-${i}`,
        name: docName,
        type: getFileType(file.name),
        uploadDate: stats.mtime.toISOString().split("T")[0],
        size: `${(stats.size / 1024 / 1024).toFixed(2)} MB`,
        url: `/uploads/${encodeURIComponent(docName)}`,
      };
      newDocs.push(newDoc);
    } catch (error) {
      console.error('Error saving file:', error);
      return { error: `Failed to save ${file.name}.` };
    }
  }

  return { newDocs };
}

export async function deleteDocument(doc: Document): Promise<{ success?: boolean, error?: string }> {
    const uploadDir = path.join(process.cwd(), 'public/uploads');
    const filePath = path.join(uploadDir, doc.name);

    try {
        await unlink(filePath);
        return { success: true };
    } catch (error: any) {
        if (error.code === 'ENOENT') {
            // File already deleted, consider it a success
            return { success: true };
        }
        console.error('Error deleting file:', error);
        return { error: `Failed to delete ${doc.name}.` };
    }
}
