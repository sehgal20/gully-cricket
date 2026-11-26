const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { randomUUID } = require('node:crypto');

const ensureDir = (dir) => { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); };

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const dir = 'uploads/photos';
    ensureDir(dir);
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const types = { '.jpeg': 'image/jpeg', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
  if (types[path.extname(file.originalname).toLowerCase()] === file.mimetype) return cb(null, true);
  cb(Object.assign(new Error('Only JPEG, PNG and WebP images are allowed'), { status: 400 }));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 40 } });

const signatures = {
  'image/jpeg': (bytes) => bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])),
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (bytes) => bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP',
};

function single(field) {
  const receive = upload.single(field);
  return (req, res, next) => receive(req, res, async (err) => {
    if (err || !req.file) return next(err);
    const removeUpload = () => fs.promises.unlink(req.file.path).catch((error) => {
      if (error.code !== 'ENOENT') console.error('Could not remove rejected upload');
    });
    try {
      const handle = await fs.promises.open(req.file.path, 'r');
      const header = Buffer.alloc(12);
      try {
        await handle.read(header, 0, header.length, 0);
      } finally {
        await handle.close();
      }
      if (!signatures[req.file.mimetype](header)) {
        await removeUpload();
        return res.status(400).json({ message: 'File contents do not match the image type' });
      }
      res.once('finish', () => {
        if (res.statusCode >= 400 && res.statusCode < 500) void removeUpload();
      });
      next();
    } catch (error) {
      await removeUpload();
      next(error);
    }
  });
}

module.exports = { single };
