const ADMIN_EMAILS = [
  'panchaldhyan007@gmail.com',
  'rajeshhathiya34@gmail.com',
  'nityaahir3@gmail.com',
  'premkardani2006@gmail.com'
];

/**
 * Checks if a given email belongs to a designated project administrator.
 * Comparison is exact, case-insensitive, and trims whitespace.
 *
 * @param {string} email
 * @returns {boolean}
 */
const isAdminEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const normalized = email.trim().toLowerCase();
  return ADMIN_EMAILS.some((adminEmail) => adminEmail.trim().toLowerCase() === normalized);
};

module.exports = {
  ADMIN_EMAILS,
  isAdminEmail
};
