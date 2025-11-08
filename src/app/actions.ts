'use server';

import { writeFile } from 'fs/promises';
import { mkdir } from 'fs/promises';
import path from 'path';
import type { Document } from '@/lib/types';

function getFileType(file: File): Document['type'] {
  if (file.type.includes('pdf')) return 'pdf';
  if (file.type.includes('word')) return 'word';
  if (file.type.includes('image')) return 'image';
  if (file.type.includes('sheet') || file.type.includes('csv')) return 'spreadsheet';
  return 'other';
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

      const newDoc: Document = {
        id: `${Date.now()}-${i}`,
        name: docName,
        type: getFileType(file),
        uploadDate: new Date().toISOString().split("T")[0],
        size: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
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
