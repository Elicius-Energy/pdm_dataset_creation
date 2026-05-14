const express = require('express');
const path = require('path');
const fs = require('fs');
const archiver = require('archiver');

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

// GET /api/dataset/summary - Dataset analytics
router.get('/summary', (req, res) => {
  const metadata = loadMetadata();
  const totalFiles = metadata.files.length;
  const annotatedFiles = metadata.files.filter(f => f.annotated).length;
  const unannotatedFiles = totalFiles - annotatedFiles;

  // Count files per tag
  const tagCounts = {};
  metadata.files.forEach(file => {
    if (file.tags && file.tags.length > 0) {
      file.tags.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    }
  });

  const progressPercent = totalFiles > 0
    ? Math.round((annotatedFiles / totalFiles) * 100)
    : 0;

  res.json({
    success: true,
    summary: {
      totalFiles,
      annotatedFiles,
      unannotatedFiles,
      progressPercent,
      tagCounts,
      tagCounters: metadata.tagCounters || {}
    }
  });
});

// GET /api/dataset/download - Download ZIP of renamed files + metadata
router.get('/download', (req, res) => {
  const metadata = loadMetadata();

  if (metadata.files.length === 0) {
    return res.status(400).json({ success: false, message: 'No files to download' });
  }

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename=pdm_dataset.zip');

  const archive = archiver('zip', { zlib: { level: 6 } });
  archive.pipe(res);

  // Add all wav files
  metadata.files.forEach(file => {
    const filePath = path.join(uploadsDir, file.currentName);
    if (fs.existsSync(filePath)) {
      archive.file(filePath, { name: file.currentName });
    }
  });

  // Create clean metadata JSON for export
  const exportMetadata = metadata.files.map(file => ({
    file: file.currentName,
    originalName: file.originalName,
    description: file.description,
    tags: file.tags,
    annotated: file.annotated,
    annotatedAt: file.annotatedAt || null
  }));

  archive.append(JSON.stringify(exportMetadata, null, 2), { name: 'metadata.json' });

  archive.finalize();
});

// DELETE /api/dataset/reset - Reset entire dataset
router.delete('/reset', (req, res) => {
  const metadata = loadMetadata();

  // Delete all wav files
  metadata.files.forEach(file => {
    const filePath = path.join(uploadsDir, file.currentName);
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  });

  // Reset metadata
  fs.writeFileSync(metadataPath, JSON.stringify({ files: [], tagCounters: {} }, null, 2));

  res.json({ success: true, message: 'Dataset reset successfully' });
});

module.exports = router;
