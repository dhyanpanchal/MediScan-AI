import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, User as UserIcon, Phone, Calendar, ArrowRight, Loader2, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/api';
import BrandLogo from '../components/BrandLogo';

const RegisterPage = () => {
  const { register, loginWithGoogle, googlePopupError } = useAuth();
  const navigate = useNavigate();

  // Form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [googleOriginBlocked, setGoogleOriginBlocked] = useState(false);
  const [directGoogleEmail, setDirectGoogleEmail] = useState('');

  // Google OAuth simulation state
  const [oauthSimulating, setOauthSimulating] = useState(false);
  const [oauthStatus, setOauthStatus] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      return setError('Name, email, and password are required fields.');
    }

    setError('');
    setLoading(true);
    try {
      const res = await register({
        name,
        email,
        password,
        phone: phone || null,
        dateOfBirth: dateOfBirth || null,
        gender: gender || null
      });
      navigate('/login', {
        replace: true,
        state: { otpRequired: true, email: res.email || email.trim(), message: res.message }
      });
    } catch (err) {
      setError(err.message || 'Registration failed. Please verify inputs.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoGoogleLogin = async (overrideEmail) => {
    setError('');
    const candidate = typeof overrideEmail === 'string' ? overrideEmail : email;
    const targetEmail = (candidate && candidate.includes('@')) ? candidate.trim() : '';
    if (!targetEmail) {
      return setError('Please enter your Google email address to register directly.');
    }
    setOauthSimulating(true);
    const targetName = (name && name.trim()) ? name.trim() : targetEmail.split('@')[0];
    setOauthStatus(`Signing up with Google Account (${targetEmail})...`);
    try {
      await loginWithGoogle(
        'google_demo_token_' + Date.now(),
        targetEmail,
        targetName,
        true
      );
      setOauthSimulating(false);
      setGoogleOriginBlocked(false);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Google account registration failed.');
      setOauthSimulating(false);
    }
  };

  const handleGoogleOAuth = async () => {
    setError('');
    setGoogleOriginBlocked(false);
    setOauthSimulating(true);
    setOauthStatus('Connecting to Google Identity Services...');

    try {
      // Get Google Client ID from backend config
      const config = await api.getGoogleConfig();
      
      if (!config || !config.clientId) {
        if (import.meta.env.DEV) return handleDemoGoogleLogin();
        throw new Error('Google sign-up is unavailable. Please register with your email and password.');
      }

      // Real Google Identity Services prompt flow
      /* global google */
      if (typeof google === 'undefined') {
        throw new Error('Google identity client script failed to load. Please verify internet connectivity.');
      }

      setOauthStatus('Opening Google Accounts chooser...');
      
      const client = google.accounts.oauth2.initTokenClient({
        client_id: config.clientId,
        scope: 'email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse && tokenResponse.access_token) {
            setOauthStatus('Authenticating user profile via Google API...');
            try {
              // Fetch user info from Google's endpoint
              const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: { Authorization: `Bearer ${tokenResponse.access_token}` }
              });
              const userInfo = await userInfoRes.json();
              
              if (!userInfo || !userInfo.email) {
                throw new Error('Failed to retrieve user email from Google Accounts');
              }

              setOauthStatus(`Google account verified (${userInfo.email}). Syncing session...`);
              
              // Register/Login user on our backend using real email/name
              await loginWithGoogle(
                tokenResponse.access_token,
                userInfo.email,
                userInfo.name || userInfo.email.split('@')[0],
                true
              );

              setOauthSimulating(false);
              navigate('/dashboard');
            } catch (authErr) {
              console.error('Google OAuth backend sync error:', authErr);
              setError(authErr.message || 'Google OAuth backend synchronization failed.');
              setOauthSimulating(false);
            }
          } else {
            setError('Google OAuth authorization was declined.');
            setOauthSimulating(false);
          }
        },
        error_callback: (err) => {
          console.warn('Google Accounts error callback:', err);
          if (import.meta.env.DEV) {
            setDirectGoogleEmail((email && email.includes('@')) ? email.trim() : '');
            setGoogleOriginBlocked(true);
          }
          setError(googlePopupError(err));
          setOauthSimulating(false);
        }
      });

      client.requestAccessToken();
    } catch (err) {
      console.error('Google registration trigger failed:', err);
      setError(err.message || 'Failed to initialize Google Sign-In.');
      setOauthSimulating(false);
    }
  };

  return (
    <div className="auth-wrapper">
      {/* Simulation Overlay */}
      {oauthSimulating && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(11, 15, 25, 0.95)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          backdropFilter: 'blur(8px)',
          padding: '1.5rem'
        }}>
          <div style={{ maxWidth: '420px', width: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
            <Loader2 size={48} className="badge-normal" style={{ animation: 'spin 2s linear infinite', background: 'none' }} />
            <h3 style={{ fontSize: '1.5rem', fontWeight: '700' }} className="gradient-text">Google Accounts</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: 1.5 }}>{oauthStatus}</p>

            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.03)', padding: '0.75rem 1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', width: '100%' }}>
              Current Origin: <code style={{ color: 'var(--primary)' }}>{window.location.origin}</code>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', width: '100%', marginTop: '0.5rem' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setOauthSimulating(false)}
                style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.875rem' }}
              >
                Cancel
              </button>
            </div>
          </div>
          <style>{`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}</style>
        </div>
      )}

      <div style={{ maxWidth: '460px', width: '100%' }} className="fade-in">
        
        {/* Back Link */}
        <Link to="/" style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.25rem',
          color: 'var(--text-muted)',
          fontSize: '0.875rem',
          marginBottom: '1.5rem'
        }}>
          ← Back to homepage
        </Link>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ marginBottom: '1.25rem' }}>
            <BrandLogo size="lg" />
          </div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: '800', margin: 0 }}>Create clinical account</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Access OCR medicine scans and document analytics</p>
        </div>

        {/* Card */}
        <div className="card" style={{ padding: 'clamp(20px, 4vw, 32px)' }}>
          {error && (
            <div style={{
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid var(--danger)',
              borderRadius: 'var(--radius-sm)',
              padding: '0.75rem 1rem',
              color: 'var(--danger)',
              fontSize: '0.85rem',
              marginBottom: '1.25rem',
              fontWeight: '500'
            }}>
              <div>{error}</div>
              {import.meta.env.DEV && googleOriginBlocked && (
                <div style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid rgba(239, 68, 68, 0.25)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <input
                    type="email"
                    placeholder="Enter your Google email (e.g. name@gmail.com)"
                    value={directGoogleEmail}
                    onChange={(e) => setDirectGoogleEmail(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: '1px solid var(--border-color)',
                      background: 'var(--bg-input)',
                      color: 'var(--text-primary)',
                      fontSize: '0.85rem'
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => handleDemoGoogleLogin(directGoogleEmail)}
                    style={{ width: '100%', padding: '0.55rem 0.9rem', fontSize: '0.85rem' }}
                  >
                    Sign Up Directly with Google Email <ArrowRight size={14} />
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Full Name *</label>
              <div className="input-icon-group">
                <UserIcon size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  type="text"
                  id="name"
                  placeholder="Dr. Sarah Jenkins"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email_address">Email Address *</label>
              <div className="input-icon-group">
                <Mail size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  type="text"
                  id="email_address"
                  placeholder="s.jenkins@clinic.org"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="password">Password *</label>
              <div className="input-icon-group">
                <Lock size={18} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  placeholder="Create secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: '4px',
                    cursor: 'pointer',
                    color: showPassword ? 'var(--secondary)' : 'var(--text-dark)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'color 0.2s ease',
                    flexShrink: 0
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Grid for demographical metadata */}
            <div className="form-row-2col">
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-muted)' }} htmlFor="phone">Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="tel"
                    id="phone"
                    className="form-control"
                    placeholder="+1 555-0199"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    disabled={loading}
                    style={{ paddingLeft: '2.5rem' }}
                  />
                  <Phone size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} />
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.875rem', fontWeight: '500', color: 'var(--text-muted)' }} htmlFor="dob">Date of Birth</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="date"
                    id="dob"
                    className="form-control"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    disabled={loading}
                    style={{ paddingLeft: '2.5rem' }}
                  />
                  <Calendar size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dark)' }} />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="gender">Gender</label>
              <select
                id="gender"
                className="form-control"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                disabled={loading}
              >
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other / Decline to state</option>
              </select>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }} disabled={loading}>
              {loading ? 'Creating Account...' : 'Register'} <ArrowRight size={16} />
            </button>
          </form>

          {/* Divider */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            margin: '1.5rem 0',
            color: 'var(--text-dark)',
            fontSize: '0.75rem',
            textTransform: 'uppercase',
            letterSpacing: '0.05em'
          }}>
            <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color)' }} />
            <span style={{ padding: '0 0.75rem' }}>or sign up via</span>
            <hr style={{ flex: 1, border: 'none', borderTop: '1px solid var(--border-color)' }} />
          </div>

          {/* Google OAuth Trigger */}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleGoogleOAuth}
            style={{ 
              width: '100%', 
              gap: '0.75rem',
              background: 'rgba(255, 255, 255, 0.03)',
              border: '1px solid var(--border-color)',
              color: 'var(--text-main)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            disabled={loading}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>
        </div>

        {/* Footer */}
        <p style={{
          textAlign: 'center',
          color: 'var(--text-muted)',
          fontSize: '0.875rem',
          marginTop: '1.5rem'
        }}>
          Already registered? <Link to="/login" style={{ color: 'var(--primary)', fontWeight: '600' }}>Log in here</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
