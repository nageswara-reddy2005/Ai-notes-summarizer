const express = require('express');
const multer = require('multer');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/plain') {
      cb(null, true);
    } else {
      cb(new Error('Only .txt files are allowed'), false);
    }
  }
});

// In-memory storage for transcripts (in production, use a database)
const transcripts = [];
let transcriptIdCounter = 1;

// Upload transcript file
router.post('/upload', authenticateToken, upload.single('transcript'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const transcriptText = req.file.buffer.toString('utf8');
    
    if (!transcriptText.trim()) {
      return res.status(400).json({ error: 'Uploaded file is empty' });
    }

    const transcript = {
      id: transcriptIdCounter++,
      userId: req.user.userId,
      filename: req.file.originalname,
      content: transcriptText,
      uploadedAt: new Date(),
      type: 'file'
    };

    transcripts.push(transcript);

    res.json({
      message: 'Transcript uploaded successfully',
      transcript: {
        id: transcript.id,
        filename: transcript.filename,
        content: transcript.content,
        uploadedAt: transcript.uploadedAt
      }
    });

  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload transcript' });
  }
});

// Save pasted transcript text
router.post('/paste', authenticateToken, (req, res) => {
  try {
    const { content, title } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Transcript content is required' });
    }

    const transcript = {
      id: transcriptIdCounter++,
      userId: req.user.userId,
      filename: title || 'Pasted Transcript',
      content: content.trim(),
      uploadedAt: new Date(),
      type: 'paste'
    };

    transcripts.push(transcript);

    res.json({
      message: 'Transcript saved successfully',
      transcript: {
        id: transcript.id,
        filename: transcript.filename,
        content: transcript.content,
        uploadedAt: transcript.uploadedAt
      }
    });

  } catch (error) {
    console.error('Paste error:', error);
    res.status(500).json({ error: 'Failed to save transcript' });
  }
});

// Get user's transcripts
router.get('/list', authenticateToken, (req, res) => {
  try {
    const userTranscripts = transcripts
      .filter(t => t.userId === req.user.userId)
      .map(t => ({
        id: t.id,
        filename: t.filename,
        uploadedAt: t.uploadedAt,
        type: t.type,
        preview: t.content.substring(0, 200) + (t.content.length > 200 ? '...' : '')
      }))
      .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

    res.json({ transcripts: userTranscripts });

  } catch (error) {
    console.error('List transcripts error:', error);
    res.status(500).json({ error: 'Failed to get transcripts' });
  }
});

// Get specific transcript
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const transcriptId = parseInt(req.params.id);
    const transcript = transcripts.find(t => 
      t.id === transcriptId && t.userId === req.user.userId
    );

    if (!transcript) {
      return res.status(404).json({ error: 'Transcript not found' });
    }

    res.json({
      transcript: {
        id: transcript.id,
        filename: transcript.filename,
        content: transcript.content,
        uploadedAt: transcript.uploadedAt,
        type: transcript.type
      }
    });

  } catch (error) {
    console.error('Get transcript error:', error);
    res.status(500).json({ error: 'Failed to get transcript' });
  }
});

// Delete transcript
router.delete('/:id', authenticateToken, (req, res) => {
  try {
    const transcriptId = parseInt(req.params.id);
    const transcriptIndex = transcripts.findIndex(t => 
      t.id === transcriptId && t.userId === req.user.userId
    );

    if (transcriptIndex === -1) {
      return res.status(404).json({ error: 'Transcript not found' });
    }

    transcripts.splice(transcriptIndex, 1);

    res.json({ message: 'Transcript deleted successfully' });

  } catch (error) {
    console.error('Delete transcript error:', error);
    res.status(500).json({ error: 'Failed to delete transcript' });
  }
});

module.exports = router;
