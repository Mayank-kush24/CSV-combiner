const express = require('express');
const { stringify } = require('csv-stringify/sync');
const path = require('path');

const app = express();
const PORT = 2000;

// Middleware
app.use(express.json({ limit: '50mb' })); // Increase limit for large CSV files
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// API routes (must be defined before static files)
// Helper function to parse CSV line properly handling quoted fields
function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    const nextChar = line[i + 1];
    
    if (char === '"') {
      if (inQuotes && nextChar === '"') {
        // Escaped quote
        current += '"';
        i++; // Skip next quote
      } else {
        // Toggle quote state
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // Field separator
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  // Add last field
  result.push(current.trim());
  return result;
}

// Helper function to parse CSV text
function parseCSVText(csvText) {
  return new Promise((resolve, reject) => {
    try {
      const results = [];
      const lines = csvText.trim().split(/\r?\n/).filter(line => line.trim());
      
      if (lines.length === 0) {
        return resolve([]);
      }

      // Parse header
      const header = parseCSVLine(lines[0]).map(h => h.replace(/^"|"$/g, ''));
      
      // Parse rows
      for (let i = 1; i < lines.length; i++) {
        if (lines[i].trim()) {
          const values = parseCSVLine(lines[i]).map(v => v.replace(/^"|"$/g, ''));
          const row = {};
          header.forEach((h, idx) => {
            row[h] = values[idx] || '';
          });
          results.push(row);
        }
      }
      
      resolve(results);
    } catch (error) {
      reject(error);
    }
  });
}

// Helper function to combine CSV data
function combineCSVData(csvDataArray) {
  if (csvDataArray.length === 0) {
    return [];
  }

  // Get all unique headers from all CSVs
  const allHeaders = new Set();
  csvDataArray.forEach(data => {
    if (data.length > 0) {
      Object.keys(data[0]).forEach(key => allHeaders.add(key));
    }
  });

  const combinedHeaders = Array.from(allHeaders);
  const combinedData = [];

  // Combine all rows
  csvDataArray.forEach(data => {
    data.forEach(row => {
      const combinedRow = {};
      combinedHeaders.forEach(header => {
        combinedRow[header] = row[header] || '';
      });
      combinedData.push(combinedRow);
    });
  });

  return { headers: combinedHeaders, data: combinedData };
}

// Test endpoint
app.get('/api/test', (req, res) => {
  res.json({ status: 'Server is running!' });
});

// API endpoint to combine CSVs
app.post('/api/combine', async (req, res) => {
  console.log('API /api/combine called');
  console.log('Request body keys:', Object.keys(req.body || {}));
  try {
    const { csvTexts } = req.body;

    if (!csvTexts || !Array.isArray(csvTexts) || csvTexts.length === 0) {
      return res.status(400).json({ error: 'Please provide at least one CSV text' });
    }

    // Parse all CSV texts
    const parsedData = [];
    for (const csvText of csvTexts) {
      if (csvText && csvText.trim()) {
        const data = await parseCSVText(csvText);
        if (data.length > 0) {
          parsedData.push(data);
        }
      }
    }

    if (parsedData.length === 0) {
      return res.status(400).json({ error: 'No valid CSV data found' });
    }

    // Combine all CSV data
    const { headers, data } = combineCSVData(parsedData);

    // Convert to CSV string
    const csvString = stringify(data, {
      header: true,
      columns: headers
    });

    res.json({ csv: csvString, rowCount: data.length, columnCount: headers.length });
  } catch (error) {
    console.error('Error combining CSVs:', error);
    res.status(500).json({ error: 'Failed to combine CSVs: ' + error.message });
  }
});

// Static files (must be after API routes)
app.use(express.static('public'));

// Start server
app.listen(PORT, () => {
  console.log(`CSV Combiner server running on http://localhost:${PORT}`);
});

