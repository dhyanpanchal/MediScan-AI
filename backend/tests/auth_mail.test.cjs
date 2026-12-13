const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const vm = require('node:vm');
const { createRequire } = require('node:module');

// Exercise the real templates and controller with no SMTP or database traffic.
function fixture({ reject = false, configured = true } = {}) {
  const env = {
    EMAIL_USER: 'sender@gmail.com', EMAIL_FROM: 'old@example.org',
    EMAIL_PASS: configured ? 'abcd efgh ijkl mnop' : '', JWT_SECRET: 'test-only'
  };
  const messages = [];
  const logs = [];
  let account;
  class User {
    constructor(data) { Object.assign(this, data, { _id: 'test', id: 'test', isNew: true }); }
    async validate() {}
    async save() { account = this; this.isNew = false; }
    async comparePassword(password) { return password === this.password; }
    static async findOne() { return account; }
    static async updateOne(filter, update) {
      assert.equal(filter._id, account._id);
      assert.equal(filter.otp, account.otp);
      assert.equal(filter.otpLastSent, account.otpLastSent);
      Object.assign(account, update.$set);
    }
  }
  const log = (...args) => logs.push(args.join(' '));
  function load(path, mocks) {
    const filename = require.resolve(path);
    const native = createRequire(filename);
    const context = {
      module: { exports: {} }, process: { env }, console: { log, warn: log, error: log },
      require: key => mocks[key] || native(key)
    };
    vm.runInNewContext(fs.readFileSync(filename, 'utf8'), context, { filename });
    return context.module.exports;
  }
  const mailer = load('../src/utils/mailer', {
    nodemailer: { createTransport: options => ({
      sendMail: async message => {
        messages.push({ message, options });
        if (reject) throw new Error('private SMTP diagnostic ' + message.text);
        return { accepted: [message.to], rejected: [] };
      }
    }) }
  });
  const auth = load('../src/controllers/authController', {
    mongoose: { connection: { readyState: 1 } }, '../config/db': {},
    '../models/User': User, '../utils/mailer': mailer
  });
  const body = { email: 'patient@example.org', name: 'Test', password: 'test-password' };
  const call = async (method, extra) => {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
    await auth[method]({ body: { ...body, ...extra } }, res);
    return res;
  };
  return {
    call, messages, logs, account: () => account, seed: () => new User(body).save(),
    code: () => messages.at(-1).message.text.match(/\b\d{6}\b/)[0]
  };
}

test('signup requires email verification and issues a session only once', async () => {
  const app = fixture();
  const result = await app.call('registerUser');
  assert.equal(result.code, 201);
  assert.equal(result.data.otpRequired, true);
  assert.equal(result.data.data, undefined);
  const otp = app.code();
  assert.equal(app.account().otp, createHash('sha256').update(otp).digest('hex'));
  assert.ok((await app.call('verifyOTP', { otp })).data.data.token);
  assert.equal((await app.call('verifyOTP', { otp })).code, 400);
});

test('login, resend and recovery use the authenticated Gmail identity and separate purposes', async () => {
  const app = fixture();
  await app.seed();
  assert.equal((await app.call('resendOTP')).code, 400);
  for (const method of ['loginUser', 'resendOTP', 'forgotPassword']) {
    app.account().otpLastSent = null;
    assert.equal((await app.call(method)).data.success, true);
    const { message, options } = app.messages.at(-1);
    assert.equal(options.host, 'smtp.gmail.com');
    assert.equal(options.requireTLS, true);
    assert.equal(options.auth.pass, 'abcdefghijklmnop');
    assert.equal(message.from.address, options.auth.user);
    assert.equal(message.from.address, 'sender@gmail.com');
    assert.equal(message.to, app.account().email);
    assert.ok(message.html.includes(app.code()));
    assert.ok(!app.logs.join(' ').includes(app.code()));
    const minutes = method === 'forgotPassword' ? 15 : 5;
    assert.equal(app.account().otpExpires - app.account().otpLastSent, minutes * 60000);
  }
  const otp = app.code();
  assert.equal((await app.call('resendOTP')).code, 400);
  assert.equal((await app.call('verifyOTP', { otp })).code, 400);
  assert.equal((await app.call('resetPassword', { otp, newPassword: 'changed-password' })).data.success, true);
  assert.equal(app.account().otp, null);
});

for (const method of ['registerUser', 'loginUser', 'resendOTP', 'forgotPassword']) {
  test(method + ' handles missing or rejected SMTP without exposing a code or reporting success', async () => {
    for (const options of [{ reject: true }, { configured: false }]) {
      const app = fixture(options);
      if (method !== 'registerUser') await app.seed();
      if (method === 'resendOTP') Object.assign(app.account(), { otp: 'previous', otpPurpose: 'login' });
      const response = await app.call(method);
      assert.equal(response.code, 502);
      assert.equal(response.data.success, false);
      if (method === 'registerUser') assert.equal(app.account(), undefined);
      else {
        assert.equal(app.account().otp, null);
        assert.equal(app.account().otpLastSent, null);
      }
      const output = app.logs.join(' ') + JSON.stringify(response.data);
      assert.ok(!output.includes('private SMTP diagnostic'));
      if (options.reject) assert.ok(!output.includes(app.code()));
    }
  });
}
