export type Document = {
  id: string;
  name: string;
  type: 'pdf' | 'word' | 'image' | 'spreadsheet' | 'other';
  uploadDate: string;
  size: string;
  url?: string;
};
