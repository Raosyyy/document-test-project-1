import { FixedSizeList } from 'react-window';
import { ProcessedFile } from '../types';

interface VirtualizedFileListProps {
  files: ProcessedFile[];
}

interface RowProps {
  index: number;
  style: React.CSSProperties;
  data: ProcessedFile[];
}

function Row({ index, style, data }: RowProps) {
  const file = data[index];
  
  const getStatusBadge = () => {
    switch (file.status) {
      case 'success':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded bg-green-900/50 text-green-300 border border-green-700">
            Success
          </span>
        );
      case 'failed':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded bg-red-900/50 text-red-300 border border-red-700">
            Failed
          </span>
        );
      case 'processing':
        return (
          <span className="px-2 py-1 text-xs font-medium rounded bg-yellow-900/50 text-yellow-300 border border-yellow-700">
            Processing...
          </span>
        );
      default:
        return (
          <span className="px-2 py-1 text-xs font-medium rounded bg-gray-700 text-gray-300 border border-gray-600">
            Pending
          </span>
        );
    }
  };

  return (
    <div
      style={style}
      className={`
        flex items-center gap-4 px-4 py-2 border-b border-gray-800
        ${index % 2 === 0 ? 'bg-gray-900/30' : 'bg-gray-900/50'}
        hover:bg-gray-800/50
      `}
    >
      <div className="flex-shrink-0 w-8 text-gray-500 text-sm font-mono">
        {index + 1}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-gray-300 truncate" title={file.originalName}>
          {file.originalName}
        </div>
        {file.newName && (
          <div className="text-xs text-gray-500 truncate mt-1" title={file.newName}>
            → {file.newName}
          </div>
        )}
        {file.error && (
          <div className="text-xs text-red-400 truncate mt-1" title={file.error}>
            Error: {file.error}
          </div>
        )}
      </div>
      <div className="flex-shrink-0">
        {getStatusBadge()}
      </div>
    </div>
  );
}

export default function VirtualizedFileList({ files }: VirtualizedFileListProps) {
  if (files.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No files uploaded yet
      </div>
    );
  }

  return (
    <div className="bg-gray-900 border border-gray-700 rounded-lg overflow-hidden">
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-2">
        <div className="flex items-center gap-4 text-sm font-medium text-gray-300">
          <div className="w-8">#</div>
          <div className="flex-1">File Name</div>
          <div className="flex-shrink-0">Status</div>
        </div>
      </div>
      <FixedSizeList
        height={600}
        itemCount={files.length}
        itemSize={60}
        width="100%"
        itemData={files}
      >
        {Row}
      </FixedSizeList>
    </div>
  );
}

