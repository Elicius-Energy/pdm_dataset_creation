const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const unzipper = require('unzipper');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const uploadsDir = path.join(__dirname, '..', 'uploads');
const metadataPath = path.join(uploadsDir, 'metadata.json');

// Multer config for .wav and .zip files
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Preserve original name but ensure uniqueness
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext);
    const safeName = base.replace(/[^a-zA-Z0-9_\-]/g, '_');
    const uniqueName = `${safeName}_${Date.now()}${ext}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.wav' || ext === '.zip') {
    cb(null, true);
  } else {
    cb(new Error('Only .wav and .zip files are allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 500 * 1024 * 1024 } // 500MB max per file
});

// Helper: load or create metadata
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

// POST /api/upload - Upload .wav files or a .zip
router.post('/', upload.array('files', 500), async (req, res) => {
  try {
    const metadata = loadMetadata();
    const addedFiles = [];

    for (const file of req.files) {
      const ext = path.extname(file.originalname).toLowerCase();

      if (ext === '.zip') {
        // Extract ZIP and process .wav files inside
        const zipPath = path.join(uploadsDir, file.filename);
        const directory = await unzipper.Open.file(zipPath);

        for (const entry of directory.files) {
          if (entry.type === 'File' && path.extname(entry.path).toLowerCase() === '.wav') {
            const entryBase = path.basename(entry.path, '.wav');
            const safeName = entryBase.replace(/[^a-zA-Z0-9_\-]/g, '_');
            const wavFilename = `${safeName}_${Date.now()}_${Math.floor(Math.random() * 1000)}.wav`;
            const wavPath = path.join(uploadsDir, wavFilename);

            const content = await entry.buffer();
            fs.writeFileSync(wavPath, content);

            const fileEntry = {
              id: uuidv4(),
              originalName: path.basename(entry.path),
              currentName: wavFilename,
              description: '',
              tags: [],
              annotated: false,
              createdAt: new Date().toISOString()
            };

            metadata.files.push(fileEntry);
            addedFiles.push(fileEntry);
          }
        }

        // Remove the zip file after extraction
        fs.unlinkSync(zipPath);
      } else {
        // Regular .wav file
        const fileEntry = {
          id: uuidv4(),
          originalName: file.originalname,
          currentName: file.filename,
          description: '',
          tags: [],
          annotated: false,
          createdAt: new Date().toISOString()
        };

        metadata.files.push(fileEntry);
        addedFiles.push(fileEntry);
      }
    }

    saveMetadata(metadata);

    res.json({
      success: true,
      message: `${addedFiles.length} file(s) uploaded successfully`,
      filesAdded: addedFiles.length,
      totalFiles: metadata.files.length
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
