export interface ProcessedFile {
  id: string;
  originalName: string;
  newName: string;
  status: 'pending' | 'processing' | 'success' | 'failed';
  error?: string;
  file: File;
  processedData?: string;
  orderNumber?: string | null; // Order number detected from processing (null = child/back page)
  date?: string; // Date extracted from processing (format: YYYY-MM-DD)
  type?: 'shorty' | 'shorty plus' | 'foot orthotic'; // Document type
  patientName?: string; // Patient name
  practitionerName?: string; // Practitioner/Doctor name
}

export interface ProcessingStats {
  success: number;
  failed: number;
  remaining: number;
  total: number;
}

