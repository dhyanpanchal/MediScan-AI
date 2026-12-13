const path = require('path');
const os = require('os');

const backendRoot = path.resolve(__dirname, '../..');
const isServerless = Boolean(process.env.VERCEL || process.env.NOW_BUILDER);
// Vercel uses scratch space for OCR only. Local installs keep their existing upload paths.
const uploadDir = isServerless
  ? path.join(os.tmpdir(), 'uploads')
  : path.resolve(backendRoot, process.env.UPLOADS_DIR || 'uploads');
const uploadRoots = isServerless ? [uploadDir]
  : [...new Set([uploadDir, path.join(backendRoot, 'uploads'), path.resolve(backendRoot, '../uploads')])];

function pathsForUpload(url) {
  if (!/^\/uploads\/[a-zA-Z0-9_-]+\.(png|jpg|jpeg|webp|gif|bmp|pdf)$/i.test(url || '')) {
    throw Object.assign(new Error('Invalid stored upload reference'), { status: 400 });
  }
  const filename = url.slice('/uploads/'.length);
  return uploadRoots.map(root => {
    const target = path.resolve(root, filename);
    if (path.dirname(target) !== path.resolve(root)) throw new Error('Invalid upload path');
    return target;
  });
}
module.exports = { uploadDir, uploadRoots, pathsForUpload, isServerless };
