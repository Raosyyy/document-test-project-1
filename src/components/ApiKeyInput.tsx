import { useState, useEffect } from 'react';

interface ApiKeyInputProps {
  onApiKeyChange: (key: string) => void;
}

const API_KEY_STORAGE_KEY = 'openai_api_key';

export default function ApiKeyInput({ onApiKeyChange }: ApiKeyInputProps) {
  // Load API key from localStorage on mount
  const [apiKey, setApiKey] = useState(() => {
    return localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  });
  const [isVisible, setIsVisible] = useState(false);

  // Notify parent of initial API key
  useEffect(() => {
    if (apiKey) {
      onApiKeyChange(apiKey);
    }
  }, []); // Only run on mount

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setApiKey(value);
    // Save to localStorage
    if (value) {
      localStorage.setItem(API_KEY_STORAGE_KEY, value);
    } else {
      localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
    onApiKeyChange(value);
  };

  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-gray-300 mb-2">
        OpenAI API Key
      </label>
      <div className="relative">
        <input
          type={isVisible ? 'text' : 'password'}
          value={apiKey}
          onChange={handleChange}
          placeholder="sk-..."
          className="w-full px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-12"
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-300"
        >
          {isVisible ? '👁️' : '👁️‍🗨️'}
        </button>
      </div>
      <p className="mt-1 text-xs text-gray-500">
        Your API key is stored locally and never sent to any server except OpenAI
      </p>
    </div>
  );
}

