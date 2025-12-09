import { useState, useCallback } from 'react';
import pLimit from 'p-limit';
import ApiKeyInput from './components/ApiKeyInput';
import FileUploadZone from './components/FileUploadZone';
import StatsBar from './components/StatsBar';
import VirtualizedFileList from './components/VirtualizedFileList';
import BulkActions from './components/BulkActions';
import { ProcessedFile, ProcessingStats } from './types';
import { processFileWithOpenAI } from './utils/processFile';

const API_KEY_STORAGE_KEY = 'openai_api_key';

function App() {
  // Initialize API key from localStorage
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  });
  const [files, setFiles] = useState<ProcessedFile[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  // Create p-limit instance with concurrency of 5
  const limit = pLimit(5);

  const calculateStats = useCallback((fileList: ProcessedFile[]): ProcessingStats => {
    const total = fileList.length;
    const success = fileList.filter(f => f.status === 'success').length;
    const failed = fileList.filter(f => f.status === 'failed').length;
    const remaining = fileList.filter(f => 
      f.status === 'pending' || f.status === 'processing'
    ).length;

    return { total, success, failed, remaining };
  }, []);

  const handleFilesSelected = useCallback((selectedFiles: File[]) => {
    const newFiles: ProcessedFile[] = selectedFiles.map((file, index) => ({
      id: `${Date.now()}-${index}`,
      originalName: file.name,
      newName: '',
      status: 'pending' as const,
      file
    }));

    setFiles(prev => [...prev, ...newFiles]);
  }, []);

  const processFile = useCallback(async (fileData: ProcessedFile) => {
    // Update status to processing
    setFiles(prev => prev.map(f => 
      f.id === fileData.id ? { ...f, status: 'processing' } : f
    ));

    try {
      // Process file with OpenAI API - Base64 conversion happens ONLY here, not in state
      const processedData = await processFileWithOpenAI(fileData.file, apiKey);
      
      // Update with success - use all extracted data from OpenAI
      setFiles(prev => prev.map(f => 
        f.id === fileData.id 
          ? { 
              ...f, 
              status: 'success' as const,
              newName: processedData.filename,
              processedData: processedData.filename,
              orderNumber: processedData.orderNumber,
              date: processedData.date,
              type: processedData.type,
              patientName: processedData.patientName,
              practitionerName: processedData.practitionerName
            }
          : f
      ));
    } catch (error) {
      // Update with failure
      setFiles(prev => prev.map(f => 
        f.id === fileData.id 
          ? { 
              ...f, 
              status: 'failed' as const,
              error: error instanceof Error ? error.message : 'Unknown error'
            }
          : f
      ));
    }
  }, [apiKey]);

  const handleStartProcessing = useCallback(async () => {
    if (files.length === 0) {
      alert('Please upload files first');
      return;
    }

    if (!apiKey.trim()) {
      alert('Please enter your OpenAI API key');
      return;
    }

    setIsProcessing(true);

    // Get all pending files
    const pendingFiles = files.filter(f => f.status === 'pending');

    // Process files with p-limit (5 concurrent)
    const promises = pendingFiles.map(fileData => 
      limit(() => processFile(fileData))
    );

    await Promise.all(promises);

    setIsProcessing(false);
  }, [files, apiKey, limit, processFile]);

  const handleClearFiles = useCallback(() => {
    if (confirm('Are you sure you want to clear all files?')) {
      setFiles([]);
    }
  }, []);

  const stats = calculateStats(files);

  return (
    <div className="min-h-screen bg-gray-950 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-2">High-Volume Document Processor</h1>
        <p className="text-gray-400 mb-8">
          Batch process 1,000+ images/PDFs with OpenAI API (GPT-4o-mini)
        </p>

        <div className="mb-6">
          <ApiKeyInput onApiKeyChange={setApiKey} />
        </div>

        <div className="mb-6">
          <FileUploadZone 
            onFilesSelected={handleFilesSelected}
            disabled={isProcessing}
          />
        </div>

        {files.length > 0 && (
          <>
            <StatsBar stats={stats} />

            <div className="mb-4 flex gap-4">
              <button
                onClick={handleStartProcessing}
                disabled={isProcessing || stats.remaining === 0}
                className={`
                  px-6 py-2 rounded-lg font-medium transition-colors
                  ${isProcessing || stats.remaining === 0
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 text-white'
                  }
                `}
              >
                {isProcessing ? 'Processing...' : `Start Processing (${stats.remaining} files)`}
              </button>
              <button
                onClick={handleClearFiles}
                disabled={isProcessing}
                className={`
                  px-6 py-2 rounded-lg font-medium transition-colors
                  ${isProcessing
                    ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 text-white'
                  }
                `}
              >
                Clear All Files
              </button>
            </div>

            <BulkActions files={files} disabled={isProcessing} />

            <VirtualizedFileList files={files} />
          </>
        )}
      </div>
    </div>
  );
}

export default App;

