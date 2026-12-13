const mongoose = require('mongoose');
const crypto = require('crypto');
const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { sendOTPEmail, sendPasswordResetEmail, verifySmtpConnection, maskEmail } = require('../utils/mailer');
const { connectDB } = require('../config/db');
const { isAdminEmail } = require('../utils/adminList');
const { verifyGoogleIdentity } = require('../utils/googleIdentity');

// Cryptographically secure 6-digit OTP generator
const generateSecureOTP = () => {
  return crypto.randomInt(100000, 1000000).toString();
};

// SHA-256 hash helper for secure OTP database storage
const hashOTP = (otp) => {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
};

// Ensure database connection helper with clear, secret-safe diagnostics
const ensureConnected = async () => {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  try {
    await connectDB();
  } catch (e) {
    if (mongoose.connection.readyState === 1) {
      return;
    }

    console.error('[DB] Connection failed', e.code || e.name);
    throw Object.assign(new Error('Database service is currently unavailable. Please retry shortly.'), { status: 503 });
  }
};

// Generate JWT Helper with configurable 30-day default expiration
const generateToken = (id) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign({ id }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d'
  });
};

// A session is issued only after the code is verified, including on signup.
async function issueCode(user, purpose) {
  const recovery = purpose === 'password_reset';
  const code = generateSecureOTP();
  const hash = hashOTP(code);
  const issuedAt = new Date();
  user.otp = hash;
  user.otpExpires = new Date(issuedAt.getTime() + (recovery ? 15 : 5) * 60000);
  user.otpPurpose = purpose;
  user.otpAttempts = 0;
  user.otpLastSent = issuedAt;

  // Don't create an account that the owner can't use if SMTP is unavailable.
  const registering = user.isNew;
  if (registering) await user.validate();
  else await user.save();

  try {
    const send = recovery ? sendPasswordResetEmail : sendOTPEmail;
    await send(user.email, code);
  } catch {
    if (!registering) {
      // Never clear a newer code issued by a concurrent request.
      await User.updateOne(
        { _id: user._id, otp: hash, otpLastSent: issuedAt },
        { $set: { otp: null, otpExpires: null, otpPurpose: null, otpAttempts: 0, otpLastSent: null } }
      );
    }
    throw Object.assign(new Error('Unable to send the verification email. Please try again shortly.'), { status: 502 });
  }
  if (registering) await user.save();
}

const registerUser = async (req, res) => {
  try {
    await ensureConnected();
    const { name, email, password, phone, dateOfBirth, gender } = req.body;
    if (typeof name !== 'string' || !name.trim() || typeof password !== 'string' || !password ||
        typeof email !== 'string' || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim())) {
      return res.status(400).json({ success: false, error: 'A name, a valid email and a password are required.' });
    }

    const address = email.trim();
    if (await User.findOne({ email: address })) {
      return res.status(400).json({ success: false, error: 'User already exists with this email' });
    }

    const user = new User({ name, email: address, password, phone, dateOfBirth, gender });
    await issueCode(user, 'login');
    res.status(201).json({
      success: true, otpRequired: true, email: user.email,
      message: 'Check your inbox for a six-digit code to verify your email and finish signing in.'
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, error: 'User already exists with this email' });
    }
    res.status(error.status || 500).json({
      success: false, error: error.status ? error.message : 'Unable to register. Please try again.'
    });
  }
};

/**
 * @desc    Auth user & get token
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  try {
    await ensureConnected();
    const { email, password } = req.body;

    console.log(`[Auth Diagnostic] Stage: Login Request Received | Target: ${maskEmail(email)}`);

    if (typeof email !== 'string' || !email || typeof password !== 'string' || !password) {
      console.warn(`[Auth Diagnostic] Stage: Login Rejected | Missing email or password`);
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }

    // Find user
    const user = await User.findOne({ email: email.trim() });

    if (!user) {
      console.warn(`[Auth Diagnostic] Stage: Login Rejected | No account for ${maskEmail(email)}`);
      return res.status(404).json({
        success: false,
        error: 'No account registered with this email address. Please register first before logging in.'
      });
    }

    if (await user.comparePassword(password)) {
      // Rate limiting: 30-second cooldown between OTP generation requests
      if (user.otpLastSent && (Date.now() - new Date(user.otpLastSent).getTime() < 30000)) {
        const waitSec = Math.ceil((30000 - (Date.now() - new Date(user.otpLastSent).getTime())) / 1000);
        console.warn(`[Auth Diagnostic] Stage: Login Rate-Limited | Target: ${maskEmail(user.email)} | Cooldown: ${waitSec}s remaining`);
        return res.status(429).json({
          success: false,
          error: `Please wait ${waitSec} seconds before requesting a new security code.`
        });
      }

      await issueCode(user, 'login');

      res.json({
        success: true,
        otpRequired: true,
        email: user.email,
        message: `A security code has been sent to ${user.email}. Please check your inbox.`
      });
    } else {
      console.warn(`[Auth Diagnostic] Stage: Login Authentication Failed | Invalid credentials for: ${maskEmail(email)}`);
      res.status(401).json({ success: false, error: 'Incorrect password. Please try again.' });
    }
  } catch (error) {
    console.error('[Auth Diagnostic] Stage: Login Server Error |', error);
    res.status(error.status || 500).json({ success: false, error: error.message || 'Server error during login' });
  }
};

/**
 * @desc    Resend OTP verification code
 * @route   POST /api/auth/resend-otp
 * @access  Public
 */
const resendOTP = async (req, res) => {
  try {
    await ensureConnected();
    const { email } = req.body;

    console.log(`[Auth Diagnostic] Stage: Resend OTP Request Received | Target: ${maskEmail(email)}`);

    if (typeof email !== 'string' || !email) {
      return res.status(400).json({ success: false, error: 'Email address is required to resend security code.' });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      console.warn(`[Auth Diagnostic] Stage: Resend Rejected | User not found: ${maskEmail(email)}`);
      return res.status(404).json({ success: false, error: 'No account registered with this email address.' });
    }

    if (!user.otp || user.otpPurpose !== 'login') {
      return res.status(400).json({ success: false, error: 'Please sign in again to request a new code.' });
    }

    // Rate limiting: 60-second cooldown between resend requests
    if (user.otpLastSent && (Date.now() - new Date(user.otpLastSent).getTime() < 60000)) {
      const waitSec = Math.ceil((60000 - (Date.now() - new Date(user.otpLastSent).getTime())) / 1000);
      console.warn(`[Auth Diagnostic] Stage: Resend Rate-Limited | Target: ${maskEmail(user.email)} | Cooldown: ${waitSec}s remaining`);
      return res.status(429).json({
        success: false,
        error: `Please wait ${waitSec} seconds before requesting a new security code.`
      });
    }

    await issueCode(user, 'login');

    res.json({
      success: true,
      message: `A new security code has been sent to ${user.email}. Please check your inbox.`
    });
  } catch (error) {
    console.error('[Auth Diagnostic] Stage: Resend Server Error |', error);
    res.status(error.status || 500).json({ success: false, error: error.message || 'Server error during OTP resend' });
  }
};

/**
 * @desc    Verify OTP code and complete login
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
const verifyOTP = async (req, res) => {
  try {
    await ensureConnected();
    const { email, otp } = req.body;

    console.log(`[Auth Diagnostic] Stage: OTP Verification Request Received | Target: ${maskEmail(email)}`);

    if (typeof email !== 'string' || !email || !otp) {
      return res.status(400).json({ success: false, error: 'Email and 6-digit OTP code are required fields' });
    }

    const cleanOtp = String(otp).trim();
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | Format error (not 6 digits) for: ${maskEmail(email)}`);
      return res.status(400).json({ success: false, error: 'Security code must be exactly 6 digits.' });
    }

    const user = await User.findOne({ email: email.trim() });

    if (!user) {
      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | User not found: ${maskEmail(email)}`);
      return res.status(404).json({ success: false, error: 'User not found' });
    }

    // Check if an OTP was issued
    if (!user.otp || !user.otpExpires) {
      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | No active OTP for: ${maskEmail(email)}`);
      return res.status(400).json({ success: false, error: 'No active security code found. Please request a new one.' });
    }

    // Check expiration
    if (new Date() > new Date(user.otpExpires)) {
      user.otp = null;
      user.otpExpires = null;
      user.otpAttempts = 0;
      user.otpPurpose = null;
      await user.save();
      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | Code expired for: ${maskEmail(email)}`);
      return res.status(400).json({ success: false, error: 'Security code has expired. Please request a new code.' });
    }

    // Anti-brute force check: Maximum 5 attempts
    if ((user.otpAttempts || 0) >= 5) {
      user.otp = null;
      user.otpExpires = null;
      user.otpAttempts = 0;
      user.otpPurpose = null;
      await user.save();
      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | Brute force limit reached for: ${maskEmail(email)}`);
      return res.status(400).json({
        success: false,
        error: 'Too many incorrect attempts. For security, this code has been invalidated. Please request a new code.'
      });
    }

    // Check purpose
    if (user.otpPurpose !== 'login') {
      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | Purpose mismatch: ${user.otpPurpose} for: ${maskEmail(email)}`);
      return res.status(400).json({ success: false, error: 'Invalid verification purpose.' });
    }

    // Compare SHA-256 hash
    const enteredHash = hashOTP(cleanOtp);
    if (enteredHash !== user.otp) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      const remaining = 5 - user.otpAttempts;
      if (remaining <= 0) {
        user.otp = null;
        user.otpExpires = null;
        user.otpAttempts = 0;
        user.otpPurpose = null;
      }
      await user.save();

      console.warn(`[Auth Diagnostic] Stage: OTP Verification Failed | Hash mismatch for: ${maskEmail(email)} | Remaining attempts: ${remaining}`);
      return res.status(400).json({
        success: false,
        error: remaining > 0
          ? `Incorrect security code. ${remaining} attempt(s) remaining.`
          : 'Too many incorrect attempts. This security code has been invalidated. Please request a new code.'
      });
    }

    // Invalidate OTP immediately upon successful verification to prevent reuse
    user.otp = null;
    user.otpExpires = null;
    user.otpAttempts = 0;
    user.otpPurpose = null;
    if (isAdminEmail(user.email)) {
      user.isAdmin = true;
    }
    await user.save();

    console.log(`[Auth Diagnostic] Stage: OTP Verification Success | Target: ${maskEmail(user.email)} | Code invalidated & JWT token generated`);

    // Complete authentication and return JWT token
    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        isAdmin: user.isAdmin === true || isAdminEmail(user.email),
        token: generateToken(user.id)
      }
    });
  } catch (error) {
    console.error('[Auth Diagnostic] Stage: OTP Verification Server Error |', error);
    res.status(error.status || 500).json({ success: false, error: error.message || 'Server error during OTP verification' });
  }
};

/**
 * @desc    Google OAuth login/callback with verified Google identity
 * @route   POST /api/auth/google-oauth
 * @access  Public
 */
const googleOAuthLogin = async (req, res) => {
  try {
    const identity = await verifyGoogleIdentity(req.body || {});
    await ensureConnected();

    const userEmail = identity.email;
    const userName = identity.name || (typeof req.body?.name === 'string' && req.body.name.trim()) || userEmail.split('@')[0];
    const oauthId = identity.sub;

    // Find or create user (Mongoose syntax)
    let user = await User.findOne({ email: userEmail });
    
    if (!user) {
      if (req.body.isRegister) {
        user = await User.create({
          name: userName,
          email: userEmail,
          isAdmin: isAdminEmail(userEmail),
          oauthProvider: 'google',
          oauthId: oauthId,
          password: null // OAuth users do not need a password
        });
      } else {
        return res.status(404).json({
          success: false,
          error: 'No account registered with this Google email. Please register first before logging in.'
        });
      }
    } else {
      let needsSave = false;
      if (isAdminEmail(userEmail) && !user.isAdmin) {
        user.isAdmin = true;
        needsSave = true;
      }
      if (!user.oauthProvider) {
        user.oauthProvider = 'google';
        user.oauthId = oauthId;
        needsSave = true;
      }
      if (needsSave) {
        await user.save();
      }
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        isAdmin: user.isAdmin === true || isAdminEmail(user.email),
        token: generateToken(user.id)
      }
    });
  } catch (error) {
    console.error('Google OAuth error:', error.message || error);
    const status = error.status || 500;
    res.status(status).json({ success: false, error: error.message || 'Server error during Google OAuth authentication' });
  }
};

/**
 * @desc    Forgot password request
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res) => {
  try {
    await ensureConnected();
    const { email } = req.body;

    if (typeof email !== 'string' || !email) {
      return res.status(400).json({ success: false, error: 'Email address is required' });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      return res.status(404).json({ success: false, error: 'No user registered with this email address' });
    }

    // Rate limiting: 60-second cooldown
    if (user.otpLastSent && (Date.now() - new Date(user.otpLastSent).getTime() < 60000)) {
      const waitSec = Math.ceil((60000 - (Date.now() - new Date(user.otpLastSent).getTime())) / 1000);
      return res.status(429).json({
        success: false,
        error: `Please wait ${waitSec} seconds before requesting another recovery code.`
      });
    }

    await issueCode(user, 'password_reset');

    res.json({
      success: true,
      message: `Password recovery instructions have been sent to ${user.email}. Please check your inbox.`
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(error.status || 500).json({ success: false, error: error.message || 'Server error during forgot password' });
  }
};

/**
 * @desc    Reset password using 6-digit recovery OTP
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res) => {
  try {
    await ensureConnected();
    const { email, otp, newPassword } = req.body;

    console.log(`[Auth Diagnostic] Stage: Reset Password Request Received | Target: ${maskEmail(email)}`);

    if (typeof email !== 'string' || !email || !otp || typeof newPassword !== 'string' || !newPassword) {
      return res.status(400).json({ success: false, error: 'Email, 6-digit recovery code, and new password are required.' });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, error: 'Password must be at least 6 characters long.' });
    }

    const cleanOtp = String(otp).trim();
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      return res.status(400).json({ success: false, error: 'Recovery code must be exactly 6 digits.' });
    }

    const user = await User.findOne({ email: email.trim() });
    if (!user) {
      return res.status(404).json({ success: false, error: 'User not found.' });
    }

    if (!user.otp || !user.otpExpires) {
      return res.status(400).json({ success: false, error: 'No active recovery code found. Please request a new one.' });
    }

    // Check expiration
    if (new Date() > new Date(user.otpExpires)) {
      user.otp = null;
      user.otpExpires = null;
      user.otpAttempts = 0;
      user.otpPurpose = null;
      await user.save();
      return res.status(400).json({ success: false, error: 'Recovery code has expired. Please request a new code.' });
    }

    // Anti-brute force check: Maximum 5 attempts
    if ((user.otpAttempts || 0) >= 5) {
      user.otp = null;
      user.otpExpires = null;
      user.otpAttempts = 0;
      user.otpPurpose = null;
      await user.save();
      return res.status(400).json({
        success: false,
        error: 'Too many incorrect attempts. This recovery code has been invalidated. Please request a new code.'
      });
    }

    // Verify purpose
    if (user.otpPurpose !== 'password_reset') {
      return res.status(400).json({ success: false, error: 'Invalid verification purpose for password recovery.' });
    }

    // Verify hash
    const enteredHash = hashOTP(cleanOtp);
    if (enteredHash !== user.otp) {
      user.otpAttempts = (user.otpAttempts || 0) + 1;
      const remaining = 5 - user.otpAttempts;
      if (remaining <= 0) {
        user.otp = null;
        user.otpExpires = null;
        user.otpAttempts = 0;
        user.otpPurpose = null;
      }
      await user.save();
      return res.status(400).json({
        success: false,
        error: remaining > 0 
          ? `Invalid recovery code. ${remaining} attempt(s) remaining.` 
          : 'Too many incorrect attempts. This recovery code has been invalidated.'
      });
    }

    // Assign new password (UserSchema pre-save hook automatically hashes with bcrypt)
    user.password = newPassword;
    user.otp = null;
    user.otpExpires = null;
    user.otpAttempts = 0;
    user.otpPurpose = null;
    await user.save();

    console.log(`[Auth Diagnostic] Stage: Reset Password Success | User: ${maskEmail(user.email)} updated password successfully`);

    res.json({
      success: true,
      message: 'Password reset successfully! You can now sign in with your new password.'
    });
  } catch (error) {
    console.error('[Auth Diagnostic] Stage: Reset Password Server Error |', error);
    res.status(error.status || 500).json({ success: false, error: error.message || 'Server error during password reset' });
  }
};

const getGoogleConfig = (req, res) => {
  res.json({
    success: true,
    clientId: process.env.GOOGLE_CLIENT_ID || ''
  });
};

/**
 * @desc    Get SMTP configuration status (does not expose credentials)
 * @route   GET /api/auth/smtp-status
 * @access  Public
 */
const getSmtpStatus = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json({ success: true, smtp: await verifySmtpConnection() });
  } catch {
    res.status(500).json({ success: false, error: 'Failed to verify SMTP service' });
  }
};

/**
 * @desc    Get authenticated user profile directly from token
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Not authorized, user not found' });
    }
    res.json({
      success: true,
      data: req.user
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message || 'Failed to retrieve user profile' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  resendOTP,
  verifyOTP,
  googleOAuthLogin,
  forgotPassword,
  resetPassword,
  getGoogleConfig,
  getSmtpStatus,
  getMe
};
