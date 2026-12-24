import jwt from 'jsonwebtoken';

/**
 * Generate a signed JWT token containing user id, email, and tokenVersion.
 *
 * @param {string} userId - The user's database ID
 * @param {string} email - The user's email address
 * @param {number} [tokenVersion=0] - The user's current token version for revocation checks
 * @returns {string} Signed JWT token
 */
const generateToken = (userId, email, tokenVersion = 0) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id: String(userId), email, tv: tokenVersion },
    process.env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1d' }
  );
};

export default generateToken;
