let combinedCsvData = null;
let files = []; // Store file objects with their data

// File input handling
const fileInput = document.getElementById('fileInput');
const dropZone = document.getElementById('dropZone');
const fileList = document.getElementById('fileList');

// Click to browse
dropZone.addEventListener('click', () => {
    fileInput.click();
});

// File input change
fileInput.addEventListener('change', (e) => {
    handleFiles(Array.from(e.target.files));
    fileInput.value = ''; // Reset input
});

// Drag and drop handlers
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const droppedFiles = Array.from(e.dataTransfer.files).filter(file => 
        file.name.toLowerCase().endsWith('.csv')
    );
    handleFiles(droppedFiles);
});

// Handle dropped/selected files
async function handleFiles(newFiles) {
    for (const file of newFiles) {
        // Check if file already exists
        if (files.some(f => f.name === file.name && f.size === file.size)) {
            continue;
        }

        try {
            const text = await readFileAsText(file);
            files.push({
                file: file,
                name: file.name,
                size: file.size,
                data: text
            });
        } catch (error) {
            showStatus(`Error reading ${file.name}: ${error.message}`, 'error');
        }
    }
    updateFileList();
}

// Read file as text
function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target.result);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsText(file);
    });
}

// Update file list display
function updateFileList() {
    if (files.length === 0) {
        fileList.innerHTML = '';
        return;
    }

    fileList.innerHTML = files.map((fileObj, index) => {
        const size = formatFileSize(fileObj.size);
        return `
            <div class="file-item" data-index="${index}">
                <div class="file-info">
                    <div class="file-icon">📄</div>
                    <div class="file-details">
                        <div class="file-name">${escapeHtml(fileObj.name)}</div>
                        <div class="file-size">${size}</div>
                    </div>
                </div>
                <button class="btn-remove" data-index="${index}" title="Remove file">×</button>
            </div>
        `;
    }).join('');
}

// Event delegation for remove buttons
fileList.addEventListener('click', (e) => {
    if (e.target.classList.contains('btn-remove')) {
        const index = parseInt(e.target.getAttribute('data-index'));
        files.splice(index, 1);
        updateFileList();
    }
});

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Add files button
document.getElementById('addFileBtn').addEventListener('click', () => {
    fileInput.click();
});

// Combine CSVs
document.getElementById('combineBtn').addEventListener('click', async () => {
    if (files.length === 0) {
        showStatus('Please add at least one CSV file', 'error');
        return;
    }

    showStatus('Combining CSVs...', 'loading');
    document.getElementById('combineBtn').disabled = true;

    try {
        const csvTexts = files.map(f => f.data);

        const response = await fetch('/api/combine', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ csvTexts }),
        });

        // Check content type before parsing
        const contentType = response.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            const text = await response.text();
            console.error('Non-JSON response received:', text.substring(0, 200));
            throw new Error('Server returned non-JSON response. Make sure the server is running correctly.');
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to combine CSVs');
        }

        combinedCsvData = result.csv;
        showResult(result);
        showStatus(`Successfully combined ${result.rowCount} rows with ${result.columnCount} columns from ${files.length} file(s)!`, 'success');
    } catch (error) {
        showStatus('Error: ' + error.message, 'error');
        hideResult();
    } finally {
        document.getElementById('combineBtn').disabled = false;
    }
});

// Show result
function showResult(result) {
    const resultSection = document.getElementById('resultSection');
    const resultStats = document.getElementById('resultStats');
    
    resultStats.innerHTML = `
        <span>${result.rowCount} rows</span>
        <span>${result.columnCount} columns</span>
        <span>${files.length} files</span>
    `;
    
    resultSection.classList.remove('hidden');
}

// Hide result
function hideResult() {
    const resultSection = document.getElementById('resultSection');
    resultSection.classList.add('hidden');
    combinedCsvData = null;
}

// Show status
function showStatus(message, type) {
    const status = document.getElementById('status');
    status.textContent = message;
    status.className = `status ${type}`;
    
    if (type === 'success' || type === 'error') {
        setTimeout(() => {
            status.textContent = '';
            status.className = 'status';
        }, 5000);
    }
}

// Download combined CSV
document.getElementById('downloadBtn').addEventListener('click', () => {
    if (!combinedCsvData) {
        alert('No combined CSV available. Please combine CSVs first.');
        return;
    }

    const blob = new Blob([combinedCsvData], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `combined_csv_${new Date().getTime()}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showStatus('Download started!', 'success');
});

// Preview combined CSV
document.getElementById('previewBtn').addEventListener('click', () => {
    if (!combinedCsvData) {
        alert('No combined CSV available. Please combine CSVs first.');
        return;
    }

    const preview = document.getElementById('preview');
    
    if (preview.classList.contains('hidden')) {
        // Parse and display CSV
        const lines = combinedCsvData.trim().split('\n');
        if (lines.length === 0) {
            preview.innerHTML = '<p>No data to preview</p>';
            preview.classList.remove('hidden');
            return;
        }

        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
        const rows = lines.slice(1).map(line => 
            line.split(',').map(cell => cell.trim().replace(/^"|"$/g, ''))
        );

        let tableHTML = '<table class="preview-table"><thead><tr>';
        headers.forEach(header => {
            tableHTML += `<th>${escapeHtml(header)}</th>`;
        });
        tableHTML += '</tr></thead><tbody>';

        // Show first 100 rows for preview
        const previewRows = rows.slice(0, 100);
        previewRows.forEach(row => {
            tableHTML += '<tr>';
            headers.forEach((_, index) => {
                tableHTML += `<td>${escapeHtml(row[index] || '')}</td>`;
            });
            tableHTML += '</tr>';
        });
        tableHTML += '</tbody></table>';

        if (rows.length > 100) {
            tableHTML += `<p style="margin-top: 10px; color: #666;">Showing first 100 of ${rows.length} rows</p>`;
        }

        preview.innerHTML = tableHTML;
        preview.classList.remove('hidden');
    } else {
        preview.classList.add('hidden');
    }
});

// Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
