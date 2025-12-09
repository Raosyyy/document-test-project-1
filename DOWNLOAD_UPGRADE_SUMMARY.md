# Multi-Page Document Download Upgrade - Summary

## Overview
The download functionality has been upgraded to handle multi-page documents using smart grouping logic. Files are now grouped into multi-page PDFs based on their `orderNumber` field, then bundled into a ZIP file.

## Changes Made

### 1. New Utility File: `src/utils/download-utils.ts`
- **`groupFilesIntoDocuments()`**: Groups files into PDF documents based on orderNumber
  - Files with valid `orderNumber` → Start new PDF (Parent)
  - Files with `null`/empty `orderNumber` → Append to current PDF (Child)
- **`createPDFFromGroup()`**: Creates multi-page PDFs from grouped files
- **`downloadAllAsMultiPagePDFs()`**: Main function that orchestrates grouping, PDF creation, zipping, and download
- **`extractOrderNumber()`**: Helper to extract order number from filenames
- **`extractDate()`**: Helper to extract date from filenames

### 2. Updated Types: `src/types.ts`
- Added `orderNumber?: string | null` field to `ProcessedFile`
- Added `date?: string` field to `ProcessedFile`

### 3. Updated Component: `src/components/BulkActions.tsx`
- Replaced individual file download with multi-page PDF grouping
- Maps `ProcessedFile` to `ProcessedFileForDownload` format
- Extracts orderNumber/date from processed filenames if not already set
- Shows "Creating PDFs..." status during download

### 4. Updated Processing: `src/App.tsx`
- Extracts and stores `orderNumber` and `date` when processing files
- Uses helper functions from download-utils

## How It Works

### Grouping Algorithm
1. **Sort**: All files are sorted alphabetically by filename (e.g., scan_001.png, scan_002.png)
2. **Group**:
   - File with valid `orderNumber` → Creates new PDF group (Parent)
   - File with `null`/empty `orderNumber` → Appends to current PDF group (Child)
3. **Naming**: PDFs are named as `{Date}_{OrderNum}.pdf` (e.g., `2024-01-15_12345.pdf`)
4. **ZIP**: All PDFs are bundled into a single ZIP file

### Example
Given these files:
- `scan_001.png` with `orderNumber: "12345"` → Starts PDF `2024-01-15_12345.pdf`
- `scan_002.png` with `orderNumber: null` → Appends to `2024-01-15_12345.pdf` (page 2)
- `scan_003.png` with `orderNumber: "12346"` → Starts new PDF `2024-01-15_12346.pdf`

Result: ZIP containing:
- `2024-01-15_12345.pdf` (2 pages)
- `2024-01-15_12346.pdf` (1 page)

## Dependencies
- ✅ `jspdf` - Installed (v2.5.1)
- ✅ `jszip` - Already installed (v3.10.1)

## Usage
The "Download All" button now automatically:
1. Groups files by orderNumber
2. Creates multi-page PDFs
3. Zips all PDFs
4. Downloads the ZIP file

No changes needed to your workflow - the button works the same way, but now produces multi-page PDFs instead of individual files.

## Order Number Detection
The system automatically extracts order numbers from processed filenames using these patterns:
- `YYYY-MM-DD_ORDERNUM` format (e.g., `2024-01-15_12345.pdf`)
- Standalone numbers with separators (e.g., `scan_001.png` → `001`)
- Any sequence of 4+ digits

If no order number is detected, the file is treated as a "Child" and appended to the previous document.

