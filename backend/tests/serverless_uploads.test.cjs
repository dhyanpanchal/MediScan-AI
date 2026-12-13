const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const Scan = require('../src/models/ScanHistory');
const Report = require('../src/models/ReportHistory');

function load(name, overrides) {
  const filename = path.resolve(__dirname, '../src', name + '.js');
  const native = createRequire(filename);
  const sandbox = {
    module: { exports: {} }, Buffer, console,
    require: key => overrides[key] || native(key)
  };
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), sandbox, { filename });
  return sandbox.module.exports;
}

test('only serverless uploads retain sanitized bytes and oversized re-encoded files are rejected before writing', async () => {
  for (const isServerless of [true, false]) {
    let output = Buffer.from('sanitized');
    const writes = [];
    const multer = () => ({ single: () => (req, res, next) => next() });
    multer.memoryStorage = () => ({});
    const { single } = load('middleware/uploadMiddleware', {
      multer,
      sharp: () => ({ rotate() { return this; }, png() { return this; }, toBuffer: async () => output }),
      '../config/storage': { uploadDir: 'unused', isServerless },
      'fs/promises': { mkdir: async () => {}, writeFile: async (dest, data) => writes.push(data) }
    });
    const request = () => ({ file: { mimetype: 'image/jpeg', buffer: Buffer.from('untrusted') } });
    const req = request();
    await single('image')(req, {}, error => assert.ifError(error));
    assert.equal(req.file.buffer, undefined);
    assert.equal(req.file.uploadData, isServerless ? output : undefined);
    assert.deepEqual(writes, [output]);
    if (isServerless) {
      output = Buffer.alloc(4 * 1024 * 1024 + 1);
      await single('image')(request(), {}, error => assert.equal(error.status, 413));
      assert.equal(writes.length, 1);
    }
  }
});

for (const [name, Model, method, filename] of [
  ['scan', Scan, 'scanMedicineLabel', 'image-test.png'],
  ['report', Report, 'analyzeReportFile', 'file-test.pdf']
]) {
  test(name + ' stores bytes with history, hides them from JSON and normal queries, and cleans up before responding', async t => {
    const events = [];
    const uploadData = Buffer.from('private');
    const file = { filename, originalname: filename, mimetype: name === 'scan' ? 'image/png' : 'application/pdf', uploadData };
    const controller = load('controllers/' + name + 'Controller', {
      '../utils/ocr': { extractMedicineOcrData: async () => ({ text: 'test' }) },
      '../utils/pdfExtractor': { extractTextFromPDF: async () => 'test' },
      '../utils/llm': { analyzeMedicineLabel: async () => ({}), analyzeMedicalReport: async () => ({}) },
      '../utils/clinicalTranslations': {},
      '../utils/uploadCleanup': { cleanupUpload: async f => { assert.equal(f, file); events.push('cleanup'); } },
      ['../models/' + Model.modelName]: {
        create: async data => {
          assert.equal(data.uploadData, uploadData);
          events.push('save');
          return new Model(data);
        }
      }
    });
    const res = {
      status(code) { assert.equal(code, 201); return this; },
      json(body) {
        assert.ok(body.data.id);
        assert.equal('uploadData' in body.data, false);
        events.push('response');
      }
    };
    await controller[method]({ file, user: { id: '000000000000000000000001' } }, res);
    assert.deepEqual(events, ['save', 'cleanup', 'response']);
    t.mock.method(Model.collection, 'find', (filter, options) => {
      assert.equal(options.projection.uploadData, 0);
      return { toArray: async () => [] };
    });
    await Model.find({});
  });

  test(name + ' downloads require owner or admin and work without a filesystem copy', async t => {
    const { downloadFile } = require('../src/controllers/fileController');
    const owner = '000000000000000000000001';
    const bytes = Buffer.from('private');
    for (const candidate of [Scan, Report]) {
      t.mock.method(candidate.collection, 'findOne', async (filter, options) => {
        assert.equal(options.projection.uploadData, 1);
        assert.equal(filter.imageUrl || filter.fileUrl, '/uploads/' + filename);
        if (candidate !== Model || (filter.userId && String(filter.userId) !== owner)) return null;
        return { uploadData: bytes };
      });
    }
    for (const user of [{ id: owner }, { id: '000000000000000000000002' }, { isAdmin: true }]) {
      const res = {
        set(headers) {
          assert.equal(headers['Cache-Control'], 'no-store');
          assert.equal(headers['X-Content-Type-Options'], 'nosniff');
          assert.match(headers['Content-Security-Policy'], /sandbox/);
        },
        attachment(name) { assert.equal(name, filename); return this; },
        send(data) { assert.ok(bytes.equals(data)); return 200; },
        sendStatus(code) { return code; }
      };
      const status = await downloadFile({ user, params: { filename } }, res, error => { throw error; });
      assert.equal(status, user.isAdmin || user.id === owner ? 200 : 404);
    }
  });
}
