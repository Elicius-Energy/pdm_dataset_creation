const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', 'uploads');
const metadataPath = path.join(uploadsDir, 'metadata.json');

function loadMetadata() {
  if (fs.existsSync(metadataPath)) {
    try {
      return JSON.parse(fs.readFileSync(metadataPath, 'utf-8'));
    } catch {
      return { files: [], tagCounters: {} };
    }
  }
  return { files: [], tagCounters: {} };
}

function saveMetadata(metadata) {
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));
}

// GET /api/files - List all files
router.get('/', (req, res) => {
  const metadata = loadMetadata();
  res.json({ success: true, files: metadata.files });
});

// GET /api/files/:id - Get single file info
router.get('/:id', (req, res) => {
  const metadata = loadMetadata();
  const file = metadata.files.find(f => f.id === req.params.id);
  if (!file) {
    return res.status(404).json({ success: false, message: 'File not found' });
  }
  res.json({ success: true, file });
});

// GET /api/files/:id/audio - Stream audio file
router.get('/:id/audio', (req, res) => {
  const metadata = loadMetadata();
  const file = metadata.files.find(f => f.id === req.params.id);
  if (!file) {
    return res.status(404).json({ success: false, message: 'File not found' });
  }

  const filePath = path.join(uploadsDir, file.currentName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'Audio file not found on disk' });
  }

  const stat = fs.statSync(filePath);
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunkSize = end - start + 1;
    const stream = fs.createReadStream(filePath, { start, end });
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'audio/wav'
    });
    stream.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': 'audio/wav'
    });
    fs.createReadStream(filePath).pipe(res);
  }
});

// PUT /api/files/:id/annotate - Save annotation
router.put('/:id/annotate', (req, res) => {
  const metadata = loadMetadata();
  const fileIndex = metadata.files.findIndex(f => f.id === req.params.id);

  if (fileIndex === -1) {
    return res.status(404).json({ success: false, message: 'File not found' });
  }

  const { description, tags } = req.body;
  const file = metadata.files[fileIndex];

  // Update annotation
  file.description = description || '';
  file.tags = tags || [];
  file.annotated = true;
  file.annotatedAt = new Date().toISOString();

  // Rename file based on primary tag
  if (tags && tags.length > 0) {
    const primaryTag = tags[0].toLowerCase().replace(/\s+/g, '_');

    // Initialize tag counter if needed
    if (!metadata.tagCounters) metadata.tagCounters = {};
    if (!metadata.tagCounters[primaryTag]) metadata.tagCounters[primaryTag] = 0;
    metadata.tagCounters[primaryTag]++;

    const newFilename = `${primaryTag}_${metadata.tagCounters[primaryTag]}.wav`;
    const oldPath = path.join(uploadsDir, file.currentName);
    const newPath = path.join(uploadsDir, newFilename);

    try {
      if (fs.existsSync(oldPath)) {
        fs.renameSync(oldPath, newPath);
        file.currentName = newFilename;
      }
    } catch (err) {
      console.error('Rename error:', err);
    }
  }

  metadata.files[fileIndex] = file;
  saveMetadata(metadata);

  res.json({ success: true, file });
});

// DELETE /api/files/:id - Delete a file
router.delete('/:id', (req, res) => {
  const metadata = loadMetadata();
  const fileIndex = metadata.files.findIndex(f => f.id === req.params.id);

  if (fileIndex === -1) {
    return res.status(404).json({ success: false, message: 'File not found' });
  }

  const file = metadata.files[fileIndex];
  const filePath = path.join(uploadsDir, file.currentName);

  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error('Delete error:', err);
  }

  metadata.files.splice(fileIndex, 1);
  saveMetadata(metadata);

  res.json({ success: true, message: 'File deleted' });
});

module.exports = router;
