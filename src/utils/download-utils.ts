import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export interface ProcessedFileForDownload {
  filename: string;
  orderNumber: string | null | undefined;
  date?: string;
  type?: 'shorty' | 'shorty plus' | 'foot orthotic';
  patientName?: string;
  practitionerName?: string;
  imageData: string | Blob | File; // Base64, Blob, or File object
  [key: string]: any; // Allow additional properties
}

export interface PDFGroup {
  parent: ProcessedFileForDownload;
  children: ProcessedFileForDownload[];
  pdfName: string;
}

/**
 * Generates PDF filename in format: {date} {type} {patientName} {practitionerName} {orderNumber}.pdf
 * Only includes fields that are present, separated by spaces
 */
function generatePDFName(file: ProcessedFileForDownload): string {
  const parts: string[] = [];
  
  // Date (required, use default if missing)
  const date = file.date || new Date().toISOString().split('T')[0];
  parts.push(date);
  
  // Type (optional)
  if (file.type) {
    parts.push(file.type);
  }
  
  // Patient Name (optional)
  if (file.patientName) {
    parts.push(file.patientName);
  }
  
  // Practitioner Name (optional)
  if (file.practitionerName) {
    parts.push(file.practitionerName);
  }
  
  // Order Number (required for parent files)
  if (file.orderNumber) {
    parts.push(file.orderNumber);
  } else {
    parts.push('unknown');
  }
  
  return `${parts.join(' ')}.pdf`;
}

/**
 * Groups files into multi-page documents based on orderNumber
 * Files with valid orderNumber are "Parents" (start of new document)
 * Files with null/empty orderNumber are "Children" (append to current document)
 */
export function groupFilesIntoDocuments(files: ProcessedFileForDownload[]): PDFGroup[] {
  // Sort files alphabetically by filename
  const sortedFiles = [...files].sort((a, b) => 
    a.filename.localeCompare(b.filename, undefined, { numeric: true, sensitivity: 'base' })
  );

  const groups: PDFGroup[] = [];
  let currentGroup: PDFGroup | null = null;

  for (const file of sortedFiles) {
    const hasOrderNumber = file.orderNumber != null && 
                          file.orderNumber !== '' && 
                          file.orderNumber !== undefined;

    if (hasOrderNumber) {
      // This is a Parent - start a new document
      // Save previous group if exists
      if (currentGroup) {
        groups.push(currentGroup);
      }

      // Create new group with formatted name
      const pdfName = generatePDFName(file);
      
      currentGroup = {
        parent: file,
        children: [],
        pdfName: pdfName
      };
    } else {
      // This is a Child - append to current document
      if (currentGroup) {
        currentGroup.children.push(file);
      } else {
        // If no parent exists yet, create a default one
        const pdfName = generatePDFName(file);
        currentGroup = {
          parent: file,
          children: [],
          pdfName: pdfName
        };
      }
    }
  }

  // Don't forget the last group
  if (currentGroup) {
    groups.push(currentGroup);
  }

  return groups;
}

/**
 * Converts an image (base64, Blob, or File) to a data URL
 * Returns both the data URL and the image format
 */
async function imageToDataUrl(imageData: string | Blob | File): Promise<{ dataUrl: string; format: 'PNG' | 'JPEG' }> {
  let dataUrl: string;
  let format: 'PNG' | 'JPEG' = 'PNG';

  if (typeof imageData === 'string') {
    // Assume it's already a data URL or base64
    if (imageData.startsWith('data:')) {
      dataUrl = imageData;
      // Extract format from data URL
      if (dataUrl.includes('image/jpeg') || dataUrl.includes('image/jpg')) {
        format = 'JPEG';
      }
    } else {
      // If it's base64 without prefix, detect format and add prefix
      if (imageData.startsWith('/9j/')) {
        // JPEG base64
        format = 'JPEG';
        dataUrl = 'data:image/jpeg;base64,' + imageData;
      } else if (imageData.startsWith('iVBORw0KGgo')) {
        // PNG base64
        dataUrl = 'data:image/png;base64,' + imageData;
      } else {
        // Default to PNG if unknown
        dataUrl = 'data:image/png;base64,' + imageData;
      }
    }
  } else {
    // Convert Blob/File to data URL
    dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(imageData);
    });
    
    // Detect format from blob type or data URL
    if (imageData instanceof Blob || imageData instanceof File) {
      const mimeType = imageData.type;
      if (mimeType.includes('jpeg') || mimeType.includes('jpg')) {
        format = 'JPEG';
      }
    } else if (dataUrl.includes('image/jpeg') || dataUrl.includes('image/jpg')) {
      format = 'JPEG';
    }
  }

  return { dataUrl, format };
}

/**
 * Creates a multi-page PDF from a group of files
 */
export async function createPDFFromGroup(group: PDFGroup): Promise<Blob> {
  const pdf = new jsPDF();
  const allPages = [group.parent, ...group.children];

  for (let i = 0; i < allPages.length; i++) {
    const file = allPages[i];
    
    if (i > 0) {
      pdf.addPage();
    }

    try {
      const { dataUrl, format } = await imageToDataUrl(file.imageData);
      
      // Get image dimensions
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = dataUrl;
      });

      // Calculate dimensions to fit page
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = img.width;
      const imgHeight = img.height;
      
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const width = imgWidth * ratio;
      const height = imgHeight * ratio;
      
      const x = (pdfWidth - width) / 2;
      const y = (pdfHeight - height) / 2;

      pdf.addImage(dataUrl, format, x, y, width, height);
    } catch (error) {
      console.error(`Error adding image ${file.filename} to PDF:`, error);
      // Continue with next page even if one fails
    }
  }

  // Convert PDF to Blob
  const pdfBlob = pdf.output('blob');
  return pdfBlob;
}

/**
 * Creates PDFs for all groups and returns them as Blobs with their names
 */
export async function createAllPDFs(groups: PDFGroup[]): Promise<Array<{ name: string; blob: Blob }>> {
  const pdfs = await Promise.all(
    groups.map(async (group) => ({
      name: group.pdfName,
      blob: await createPDFFromGroup(group)
    }))
  );
  return pdfs;
}

/**
 * Creates a zip file containing all PDFs
 */
export async function zipPDFs(pdfs: Array<{ name: string; blob: Blob }>): Promise<Blob> {
  const zip = new JSZip();

  for (const pdf of pdfs) {
    zip.file(pdf.name, pdf.blob);
  }

  return zip.generateAsync({ type: 'blob' });
}

/**
 * Main function: Groups files, creates PDFs, zips them, and downloads
 */
export async function downloadAllAsMultiPagePDFs(files: ProcessedFileForDownload[]): Promise<void> {
  try {
    // Step 1: Group files into documents
    const groups = groupFilesIntoDocuments(files);
    
    if (groups.length === 0) {
      console.warn('No files to download');
      return;
    }

    // Step 2: Create PDFs for each group
    const pdfs = await createAllPDFs(groups);

    // Step 3: Zip all PDFs
    const zipBlob = await zipPDFs(pdfs);

    // Step 4: Download the zip file
    const date = new Date().toISOString().split('T')[0];
    saveAs(zipBlob, `documents_${date}.zip`);
  } catch (error) {
    console.error('Error downloading files:', error);
    throw error;
  }
}

/**
 * Helper function to extract orderNumber from processed filename/data
 * This function attempts to extract order number from various formats:
 * - "2024-01-15_12345.pdf"
 * - "scan_001.png" (extracts 001)
 * - "Document_12345_2024-01-15.pdf"
 * 
 * Returns null if no order number is found
 */
export function extractOrderNumber(filename: string): string | null {
  // Try to match patterns like: YYYY-MM-DD_ORDERNUM or ORDERNUM_YYYY-MM-DD
  const dateOrderPattern = /(\d{4}-\d{2}-\d{2})_(\d+)/;
  const match = filename.match(dateOrderPattern);
  if (match) {
    return match[2]; // Return the order number part
  }

  // Try to match standalone numbers (like scan_001, document_12345)
  const numberPattern = /[_-](\d{3,})/; // At least 3 digits
  const numberMatch = filename.match(numberPattern);
  if (numberMatch) {
    return numberMatch[1];
  }

  // Try to match any sequence of digits (fallback)
  const anyNumberPattern = /(\d{4,})/; // At least 4 digits
  const anyMatch = filename.match(anyNumberPattern);
  if (anyMatch) {
    return anyMatch[1];
  }

  return null;
}

/**
 * Helper function to extract date from processed filename/data
 * Looks for patterns like YYYY-MM-DD
 */
export function extractDate(filename: string): string | null {
  const datePattern = /(\d{4}-\d{2}-\d{2})/;
  const match = filename.match(datePattern);
  if (match) {
    return match[1];
  }
  return null;
}

