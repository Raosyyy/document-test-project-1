# High-Volume Document Processor

A React application built with Vite and Tailwind CSS for batch processing 1,000+ images/PDFs using the OpenAI API (GPT-4o-mini).

## Features

- **Concurrent Processing**: Uses `p-limit` to process up to 5 files simultaneously
- **Memory Safe**: Base64 conversion happens only during processing and is immediately garbage collected
- **Virtualized List**: Uses `react-window` to efficiently render 1,000+ file rows
- **Bulk Download**: Download all processed files as a ZIP archive
- **Dark Mode UI**: Modern dark theme with status badges

## Installation

```bash
npm install
```

## Development

```bash
npm run dev
```

## Building

```bash
npm run build
```

## Usage

1. Enter your OpenAI API key in the secure input field
2. Upload files using drag & drop or click to select (supports 1000+ files)
3. Click "Start Processing" to begin batch processing
4. Monitor progress with the stats bar
5. Download all processed files using the "Download All Processed" button

## Technical Details

### Concurrency Control
- Uses `p-limit` library with a concurrency limit of 5
- Prevents browser crashes and API rate limit issues

### Memory Safety
- Base64 strings are NOT stored in component state
- Base64 conversion happens only inside the processing function
- Base64 is garbage collected immediately after the API call

### Real OpenAI Integration
The `src/utils/processFile.ts` file contains:
- A mock `mockProcessFile` function for testing (1 second delay, random data)
- A commented block with the exact code to swap in for real OpenAI API calls

## Dependencies

- React 18
- Vite
- Tailwind CSS
- p-limit (concurrency control)
- react-dropzone (file uploads)
- react-window (virtualized list)
- jszip & file-saver (bulk download)

