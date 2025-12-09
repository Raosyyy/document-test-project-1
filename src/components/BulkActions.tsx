import { useState } from 'react';
import { ProcessedFile } from '../types';
import { 
  downloadAllAsMultiPagePDFs, 
  ProcessedFileForDownload,
  extractOrderNumber,
  extractDate
} from '../utils/download-utils';

interface BulkActionsProps {
  files: ProcessedFile[];
  disabled: boolean;
}

export default function BulkActions({ files, disabled }: BulkActionsProps) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadAll = async () => {
    const successfulFiles = files.filter(f => f.status === 'success' && f.newName);

    if (successfulFiles.length === 0) {
      alert('No successfully processed files to download');
      return;
    }

    setIsDownloading(true);

    try {
      // Map ProcessedFile to ProcessedFileForDownload
      const filesForDownload: ProcessedFileForDownload[] = successfulFiles.map(file => {
        // Use existing orderNumber/date if available, otherwise extract from newName
        const orderNumber = file.orderNumber ?? extractOrderNumber(file.newName);
        const date = file.date ?? extractDate(file.newName);

        return {
          filename: file.newName || file.originalName,
          orderNumber: orderNumber,
          date: date || undefined,
          type: file.type,
          patientName: file.patientName,
          practitionerName: file.practitionerName,
          imageData: file.file // File object will be converted to data URL in download-utils
        };
      });

      // Use the new multi-page PDF download logic
      await downloadAllAsMultiPagePDFs(filesForDownload);
    } catch (error) {
      console.error('Download failed:', error);
      alert('Failed to download files. Please try again.');
    } finally {
      setIsDownloading(false);
    }
  };

  const successfulCount = files.filter(f => f.status === 'success').length;

  return (
    <div className="mb-4">
      <button
        onClick={handleDownloadAll}
        disabled={disabled || successfulCount === 0 || isDownloading}
        className={`
          px-6 py-2 rounded-lg font-medium transition-colors
          ${disabled || successfulCount === 0 || isDownloading
            ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
          }
        `}
      >
        {isDownloading 
          ? 'Creating PDFs...' 
          : `Download All as Multi-Page PDFs (${successfulCount} files)`
        }
      </button>
    </div>
  );
}

