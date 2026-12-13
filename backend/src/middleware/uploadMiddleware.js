const multer = require('multer');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');
const { uploadDir, isServerless } = require('../config/storage');
const invalid = () => Object.assign(new Error('Upload a valid PNG, JPEG, WebP, GIF image or PDF report.'), { status: 415 });
async function validateBuffer(file, allowPdf) {
  const buffer = file.buffer;
  if (allowPdf && file.mimetype === 'application/pdf') {
    if (!buffer.subarray(0, 5).equals(Buffer.from('%PDF-')) || !buffer.includes(Buffer.from('%%EOF'))) throw invalid();
    try { await require('pdf-parse')(buffer); } catch { throw invalid(); }
    return { buffer, extension: '.pdf', mimetype: 'application/pdf' };
  }
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.mimetype)) throw invalid();
  try {
    // Decode and re-encode to reject malformed images and strip active/trailing content.
    const output = await sharp(buffer, { limitInputPixels: 40000000, failOn: 'error' }).rotate().png().toBuffer();
    return { buffer: output, extension: '.png', mimetype: 'image/png' };
  } catch { throw invalid(); }
}
// Leave room for multipart headers and for Vercel to return the sanitized file on download.
const maxBytes = (isServerless ? 4 : 10) * 1024 * 1024;
const tooLarge = () => Object.assign(new Error('Upload a smaller file. The maximum size after processing is 4 MB.'), { status: 413 });
const parser = multer({ storage: multer.memoryStorage(), limits: { fileSize: maxBytes, files: 1 } });
function single(field) {
  return (req, res, next) => parser.single(field)(req, res, async error => {
    if (isServerless && error?.code === 'LIMIT_FILE_SIZE') return next(tooLarge());
    if (error) return next(error);
    if (!req.file) return next();
    try {
      const valid = await validateBuffer(req.file, field === 'file');
      if (isServerless && valid.buffer.length > maxBytes) throw tooLarge();
      await fs.mkdir(uploadDir, { recursive: true });
      const filename = field + '-' + crypto.randomUUID() + valid.extension;
      const destination = path.join(uploadDir, filename);
      await fs.writeFile(destination, valid.buffer, { flag: 'wx' });
      req.file = { ...req.file, filename, destination: uploadDir, path: destination, mimetype: valid.mimetype, size: valid.buffer.length };
      delete req.file.buffer;
      if (isServerless) req.file.uploadData = valid.buffer;
      next();
    } catch (error) { next(error); }
  });
}
module.exports = { single, validateBuffer };
