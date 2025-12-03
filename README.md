# CSV Combiner Web Application

A beautiful, modern web application to combine multiple CSV files into one. Simply drag and drop your CSV files and download the combined result.

## Features

- ✨ Modern, responsive UI with gradient design
- 🖱️ Drag & drop CSV files directly from your system
- 📊 Combine multiple CSV files seamlessly
- 📋 Smart header merging (handles different column orders)
- 👁️ Preview combined CSV before downloading
- ⬇️ Download combined CSV with one click
- 🔄 Add/remove CSV files dynamically
- 💪 Handles quoted fields and special characters
- 📁 File browser support (click to browse)

## Installation

1. Install Node.js (v14 or higher)

2. Install dependencies:
```bash
npm install
```

## Usage

1. Start the server:
```bash
npm start
```

2. Open your browser and navigate to:
```
http://localhost:2000
```

3. Drag and drop your CSV files onto the drop zone (or click to browse)
4. Files will appear in the list below
5. Click "Combine CSVs" to merge all CSV files
6. Preview the result or download directly

## How It Works

- Drag and drop multiple CSV files from your system
- The application automatically:
  - Reads each CSV file
  - Parses the data
  - Merges all unique columns from all CSVs
  - Combines all rows
  - Preserves data integrity

## Example CSV Format

```
Name,Age,City
John,25,New York
Jane,30,Los Angeles
```

The application handles:
- Quoted fields: `"Name, Inc.",25,"New York, NY"`
- Different column orders
- Missing columns (filled with empty values)
- Special characters

## Technology Stack

- **Backend**: Node.js + Express
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **CSV Processing**: csv-stringify for output formatting

## License

MIT

