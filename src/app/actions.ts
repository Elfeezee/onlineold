
'use server';

import { writeFile, mkdir, readdir, stat, unlink } from 'fs/promises';
import path from 'path';
import type { Document, DocumentGroup } from '@/lib/types';

function getFileType(fileName: string): Document['type'] {
  const extension = path.extname(fileName).toLowerCase();
  if (extension === '.pdf') return 'pdf';
  if (['.doc', '.docx'].includes(extension)) return 'word';
  if (['.jpg', '.jpeg', '.png', '.gif', '.svg'].includes(extension)) return 'image';
  if (['.xls', '.xlsx', '.csv'].includes(extension)) return 'spreadsheet';
  return 'other';
}

// Regex to match the group name from a file name like "group-name (1).pdf"
const groupNameRegex = /^(.*?)(\s\(\d+\))?\.\w+$/;

export async function getDocuments(): Promise<{ documentGroups?: DocumentGroup[], error?: string }> {
  const uploadDir = path.join(process.cwd(), 'public/uploads');
  try {
    await mkdir(uploadDir, { recursive: true });
    const fileNames = await readdir(uploadDir);

    const documentsByGroup: { [key: string]: Document[] } = {};

    for (const name of fileNames) {
      const filePath = path.join(uploadDir, name);
      try {
        const stats = await stat(filePath);
        
        // This regex will extract "Building Permit 2024" from "Building Permit 2024 (Land Title Document).pdf"
        const groupMatch = name.match(/^(.*)\s\(/);
        const groupName = groupMatch ? groupMatch[1].trim() : name.replace(/\.[^/.]+$/, "");


        if (!documentsByGroup[groupName]) {
          documentsByGroup[groupName] = [];
        }

        documentsByGroup[groupName].push({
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

    const documentGroups: DocumentGroup[] = Object.entries(documentsByGroup).map(([groupName, files]) => {
      files.sort((a, b) => new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime());
      return {
        id: groupName,
        name: groupName,
        files: files,
        fileCount: files.length,
        mostRecentUpload: files[0]?.uploadDate || new Date().toISOString().split("T")[0],
      };
    }).sort((a, b) => new Date(b.mostRecentUpload).getTime() - new Date(a.mostRecentUpload).getTime());
    
    return { documentGroups };

  } catch (error) {
    console.error('Error reading documents:', error);
    return { error: 'Could not load documents.' };
  }
}


export async function uploadFiles(formData: FormData) {
  const groupName = formData.get('fileName') as string;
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
  let uploadDate = new Date().toISOString().split('T')[0];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const fileExtension = path.extname(file.name);
    const originalDocType = file.name.replace(fileExtension, ''); // The name we passed from the form
    
    const docName = `${groupName} (${originalDocType})${fileExtension}`;

    const filePath = path.join(uploadDir, docName);

    try {
      await writeFile(filePath, buffer);
      
      const stats = await stat(filePath);
      uploadDate = stats.mtime.toISOString().split("T")[0];

      const newDoc: Document = {
        id: docName,
        name: docName,
        type: getFileType(file.name),
        uploadDate: uploadDate,
        size: `${(stats.size / 1024 / 1024).toFixed(2)} MB`,
        url: `/uploads/${encodeURIComponent(docName)}`,
      };
      newDocs.push(newDoc);
    } catch (error) {
      console.error('Error saving file:', error);
      return { error: `Failed to save ${file.name}.` };
    }
  }

  const newGroup: DocumentGroup = {
      id: groupName,
      name: groupName,
      files: newDocs,
      fileCount: newDocs.length,
      mostRecentUpload: uploadDate
  }

  return { newGroup };
}

export async function deleteDocumentGroup(group: DocumentGroup): Promise<{ success?: boolean, error?: string }> {
    const uploadDir = path.join(process.cwd(), 'public/uploads');
    
    for (const doc of group.files) {
        const filePath = path.join(uploadDir, doc.name);
        try {
            await unlink(filePath);
        } catch (error: any) {
             if (error.code === 'ENOENT') {
                // File already deleted, continue to next
                console.warn(`File ${doc.name} not found for deletion, skipping.`);
                continue;
            }
            console.error('Error deleting file:', error);
            return { error: `Failed to delete ${doc.name}.` };
        }
    }
    return { success: true };
}
