
export type Document = {
  id: string;
  name: string;
  type: 'pdf' | 'word' | 'image' | 'spreadsheet' | 'other';
  uploadDate: string;
  size: string;
  url: string;
};

// Represents a collection of related documents uploaded together
export type DocumentGroup = {
    id: string;
    name: string; // The user-provided name for the group, e.g., "Building Permit 2024"
    fileCount: number;
    mostRecentUpload: string;
    files: Document[]; // The individual files within the group
}
