import type { Document } from './types';

export const initialDocuments: Document[] = [
  { id: '1', name: 'Building Permit - 2023-015.pdf', type: 'pdf', uploadDate: '2024-05-15', size: '2.3 MB' },
  { id: '2', name: 'Site Plan - Kaduna Central Market.pdf', type: 'pdf', uploadDate: '2024-05-14', size: '5.1 MB' },
  { id: '3', name: 'Land Use Application - Rigasa.docx', type: 'word', uploadDate: '2024-05-12', size: '150 KB' },
  { id: '4', name: 'Structural Analysis Report - Stadium Complex.docx', type: 'word', uploadDate: '2024-05-11', size: '1.8 MB' },
  { id: '5', name: 'Property Photo - Plot 1234.jpg', type: 'image', uploadDate: '2024-05-10', size: '4.2 MB' },
  { id: '6', name: 'Zoning Regulations 2024.pdf', type: 'pdf', uploadDate: '2024-05-09', size: '850 KB' },
  { id: '7', name: 'Fee Schedule 2024.xlsx', type: 'spreadsheet', uploadDate: '2024-05-08', size: '75 KB' },
  { id: '8', name: 'Inspection Checklist - Commercial.pdf', type: 'pdf', uploadDate: '2024-05-05', size: '300 KB' },
  { id: '9', name: 'Architectural Drawing - Proposed Office.jpg', type: 'image', uploadDate: '2024-05-02', size: '12.5 MB' },
  { id: '10', name: 'Environmental Impact Assessment.docx', type: 'word', uploadDate: '2024-04-28', size: '3.5 MB' },
];
