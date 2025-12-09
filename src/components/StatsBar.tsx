import { ProcessingStats } from '../types';

interface StatsBarProps {
  stats: ProcessingStats;
}

export default function StatsBar({ stats }: StatsBarProps) {
  const successRate = stats.total > 0 
    ? ((stats.success / stats.total) * 100).toFixed(1) 
    : '0';

  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 mb-4">
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2">
          <span className="text-gray-400">Total:</span>
          <span className="text-white font-semibold">{stats.total}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-green-400">✓ Success:</span>
          <span className="text-white font-semibold">{stats.success}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-red-400">✗ Failed:</span>
          <span className="text-white font-semibold">{stats.failed}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-yellow-400">⏳ Remaining:</span>
          <span className="text-white font-semibold">{stats.remaining}</span>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          <span className="text-gray-400">Success Rate:</span>
          <span className="text-white font-semibold">{successRate}%</span>
        </div>
      </div>
    </div>
  );
}

