import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import generateToken from '../utils/generateToken.js';

const BCRYPT_SALT_ROUNDS = 10;
const GOOGLE_FETCH_TIMEOUT_MS = 10000;

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  picture: user.picture || null,
});

const normalizeEmail = (email) => email.trim().toLowerCase();

const safeFetchJson = async (url, options = {}) => {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      signal: AbortSignal.timeout(GOOGLE_FETCH_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      throw new ApiError(504, 'Google authentication service timed out');
    }
    throw new ApiError(502, 'Unable to reach Google authentication service');
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return { ok: response.ok, status: response.status, data };
};

export const registerUser = async (name, email, password) => {
  const normalizedEmail = normalizeEmail(email);

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'User already exists');
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const user = new User({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
  });

  try {
    await user.save();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'User already exists');
    }
    throw err;
  }

  return user;
};

export const loginUser = async (email, password) => {
  const normalizedEmail = normalizeEmail(email);

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.password) {
    throw new ApiError(400, 'This account uses Google Sign-In. Please continue with Google.');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = generateToken(user._id, user.email, user.tokenVersion ?? 0);

  return {
    token,
    user: formatUser(user),
  };
};

export const loginWithGoogle = async (googleToken) => {
  const expectedClientId = process.env.GOOGLE_CLIENT_ID?.trim();

  if (expectedClientId) {
    const tokenInfoUrl = `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(googleToken)}`;
    const tokenInfo = await safeFetchJson(tokenInfoUrl);

    if (!tokenInfo.ok || !tokenInfo.data || tokenInfo.data.error) {
      throw new ApiError(401, 'Invalid Google Token');
    }

    const tokenAudience = tokenInfo.data.aud || tokenInfo.data.azp;
    if (tokenAudience !== expectedClientId) {
      throw new ApiError(401, 'Google token was not issued for this application');
    }
  }

  const userInfo = await safeFetchJson('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${googleToken}`,
    },
  });

  if (!userInfo.ok || !userInfo.data || userInfo.data.error) {
    throw new ApiError(401, 'Invalid Google Token');
  }

  const { sub: googleId, email, name, picture, email_verified: emailVerified } = userInfo.data;

  if (!email || typeof email !== 'string') {
    throw new ApiError(401, 'Google account did not provide an email address');
  }

  if (emailVerified !== true && emailVerified !== 'true') {
    throw new ApiError(401, 'Google account email is not verified');
  }

  const normalizedEmail = normalizeEmail(email);

  let user = googleId
    ? await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] })
    : await User.findOne({ email: normalizedEmail });

  if (!user) {
    user = new User({
      name: (typeof name === 'string' && name.trim()) ? name.trim() : normalizedEmail.split('@')[0],
      email: normalizedEmail,
      picture: typeof picture === 'string' ? picture : undefined,
      googleId: typeof googleId === 'string' ? googleId : undefined,
    });

    try {
      await user.save();
    } catch (err) {
      if (err.code === 11000) {
        user = await User.findOne({ email: normalizedEmail });
        if (!user) {
          throw new ApiError(409, 'Account conflict during Google Sign-In. Please retry.');
        }
      } else {
        throw err;
      }
    }
  } else {
    let shouldSave = false;

    if (googleId && !user.googleId) {
      user.googleId = googleId;
      shouldSave = true;
    }

    if (typeof picture === 'string' && picture && !user.picture) {
      user.picture = picture;
      shouldSave = true;
    }

    if (shouldSave) {
      await user.save();
    }
  }

  const backendToken = generateToken(user._id, user.email, user.tokenVersion ?? 0);

  return {
    token: backendToken,
    user: formatUser(user),
  };
};

export const getCurrentUser = async (userId) => {
  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new ApiError(401, 'Not authorized, user no longer exists');
  }
  return formatUser(user);
};

export const logoutUser = async (userId) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $inc: { tokenVersion: 1 } },
    { returnDocument: 'after' }
  );
  if (!user) {
    throw new ApiError(401, 'Not authorized, user no longer exists');
  }
  return true;
};
