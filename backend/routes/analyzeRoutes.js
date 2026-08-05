import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { spawn } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Ensure the temporary uploads directory exists in the backend root
const uploadsDir = path.join(path.dirname(__dirname), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer storage configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// POST route /api/analyze-outfit
router.post('/analyze-outfit', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image file uploaded' });
    }

    const imagePath = req.file.path;
    const scriptPath = path.join(path.dirname(__dirname), 'extract_silhouette.py');

    // Spawn the Python silhouette analysis process in unbuffered mode
    const pythonProcess = spawn('python3', ['-u', scriptPath, imagePath]);

    // Handle process errors to catch execution crashes immediately
    pythonProcess.on('error', (err) => {
      console.error('Python spawn error:', err);
      // Clean up temporary uploaded file asynchronously
      fs.unlink(imagePath, (unlinkErr) => {
        if (unlinkErr) console.error('Failed to delete temporary upload file:', unlinkErr);
      });
      if (!res.headersSent) {
        return res.status(500).json({ success: false, error: err.message });
      }
    });

    let stdoutData = '';
    let stderrData = '';

    pythonProcess.stdout.on('data', (data) => {
      stdoutData += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
      stderrData += data.toString();
    });

    pythonProcess.on('close', (code) => {
      // Clean up temporary uploaded file asynchronously
      fs.unlink(imagePath, (unlinkErr) => {
        if (unlinkErr) console.error('Failed to delete temporary upload file:', unlinkErr);
      });

      if (!res.headersSent && !stdoutData.trim()) {
        return res.status(500).json({ success: false, error: 'Process exited without output' });
      }

      try {
        let bodyType = 'rectangle';

        if (code === 0 && stdoutData.trim()) {
          try {
            const result = JSON.parse(stdoutData.trim());
            if (result.success === false) {
              console.error('Python silhouette analysis reported failure:', result.error || 'Unknown error');
              bodyType = 'rectangle';
            } else {
              bodyType = result.body_type || 'rectangle';
            }
          } catch (parseErr) {
            console.error('Failed to parse Python output:', parseErr);
            bodyType = 'rectangle';
          }
        } else {
          console.error(`Python script exited with code ${code}. Stderr: ${stderrData}`);
          bodyType = 'rectangle';
        }

        // Read clothesDb.json
        const dbPath = path.join(path.dirname(__dirname), 'clothesDb.json');
        let clothes = [];
        if (fs.existsSync(dbPath)) {
          const dbData = fs.readFileSync(dbPath, 'utf8');
          clothes = JSON.parse(dbData);
        } else {
          console.error('clothesDb.json not found at:', dbPath);
        }

        // Filter and recommend 1 item per category (SHIRTS, PANTS, FOOTWEAR, ACCESSORIES)
        // suitable for the user's analyzed bodyType
        const categories = ['SHIRTS', 'PANTS', 'FOOTWEAR', 'ACCESSORIES'];
        const recommendations = {};

        categories.forEach(cat => {
          const itemsInCat = clothes.filter(item => 
            item.category.toUpperCase() === cat &&
            item.suitable_body_types.includes(bodyType)
          );

          if (itemsInCat.length > 0) {
            // Pick a random matching item to make it dynamic
            const randomIndex = Math.floor(Math.random() * itemsInCat.length);
            recommendations[cat] = itemsInCat[randomIndex];
          } else {
            // Fallback to any item in that category
            const anyItemsInCat = clothes.filter(item => item.category.toUpperCase() === cat);
            if (anyItemsInCat.length > 0) {
              recommendations[cat] = anyItemsInCat[0];
            } else {
              recommendations[cat] = null;
            }
          }
        });

        if (!res.headersSent) {
          return res.json({
            success: true,
            body_type: bodyType,
            silhouette_url: '/uploads/silhouette.png',
            recommendations
          });
        }

      } catch (err) {
        console.error('Error in analyze-outfit callback processing:', err);
        if (!res.headersSent) {
          return res.status(500).json({ success: false, error: 'AI recommendation processing failed' });
        }
      }
    });

  } catch (err) {
    console.error('Error in analyze-outfit route:', err);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
});

export default router;
