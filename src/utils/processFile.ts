/**
 * Mock processFile function - simulates API call with 1 second delay
 * Returns random processed data
 */
export async function mockProcessFile(file: File): Promise<ProcessedFileData> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  // Return random processed data
  const randomId = Math.random().toString(36).substring(7);
  return {
    filename: `Processed_${randomId}_${file.name}`,
    orderNumber: null,
    date: new Date().toISOString().split('T')[0],
    type: undefined,
    patientName: undefined,
    practitionerName: undefined
  };
}

export interface ProcessedFileData {
  filename: string;
  orderNumber: string | null;
  date?: string;
  type?: 'shorty' | 'shorty plus' | 'foot orthotic';
  patientName?: string;
  practitionerName?: string;
}

/**
 * REAL OpenAI API Implementation
 * 
 * IMPORTANT MEMORY SAFETY:
 * - Base64 is created ONLY inside this function
 * - Base64 is NOT stored in state
 * - Base64 is garbage collected immediately after API call
 */
export async function processFileWithOpenAI(file: File, apiKey: string): Promise<ProcessedFileData> {
  if (!apiKey || !apiKey.trim()) {
    throw new Error('OpenAI API key is required');
  }

  // Convert file to Base64 ONLY here, not in component state
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Extract base64 string (remove data:image/png;base64, prefix)
      const base64String = result.split(',')[1];
      resolve(base64String);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Analyze this medical document image and extract the following information. Return ONLY a valid JSON object with this exact structure (no markdown, no code blocks, just the JSON):

{
  "orderNumber": "the order number if found, or null if not found",
  "date": "YYYY-MM-DD format if found, or null",
  "type": "one of: 'shorty', 'shorty plus', 'foot orthotic', or null if not found",
  "patientName": "patient name if found, or null",
  "practitionerName": "doctor/practitioner name if found, or null"
}

If a field cannot be found in the document, set it to null. Be precise and only extract information that is clearly visible in the document.`
              },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${file.type};base64,${base64}`
                }
              }
            ]
          }
        ],
        response_format: { type: 'json_object' },
        max_tokens: 300
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API Error: ${response.status} ${response.statusText} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content.trim();
    
    // Parse the JSON response
    let extractedData: any;
    try {
      extractedData = JSON.parse(content);
    } catch (parseError) {
      // If JSON parsing fails, try to extract JSON from markdown code blocks
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        extractedData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse OpenAI response as JSON');
      }
    }

    // Generate filename from extracted data
    const parts: string[] = [];
    if (extractedData.date) parts.push(extractedData.date);
    if (extractedData.type) parts.push(extractedData.type);
    if (extractedData.patientName) parts.push(extractedData.patientName);
    if (extractedData.practitionerName) parts.push(extractedData.practitionerName);
    if (extractedData.orderNumber) parts.push(extractedData.orderNumber);
    
    const filename = parts.length > 0 
      ? `${parts.join(' ')}.pdf`
      : file.name;

    // Base64 goes out of scope here - garbage collected
    return {
      filename,
      orderNumber: extractedData.orderNumber || null,
      date: extractedData.date || undefined,
      type: extractedData.type || undefined,
      patientName: extractedData.patientName || undefined,
      practitionerName: extractedData.practitionerName || undefined
    };
  } catch (error) {
    // Base64 goes out of scope here even on error - garbage collected
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('Unknown error processing file with OpenAI');
  }
}

