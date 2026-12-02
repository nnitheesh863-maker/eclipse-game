import bcrypt from 'bcryptjs';
import { registerSchema, loginSchema } from '../validators/schemas.js';
import { dataStore } from '../services/dataStore.js';
import { ConflictError, UnauthorizedError } from '../utils/errors.js';
import { signToken } from '../middleware/auth.middleware.js';

export async function register(req, res, next) {
  try {
    const body = registerSchema.parse(req.body);
    const [byEmail, byUser] = await Promise.all([
      dataStore.findUserByEmail(body.email),
      dataStore.findUserByUsername(body.username),
    ]);

    if (byEmail) throw new ConflictError('An account with that email already exists');
    if (byUser) throw new ConflictError('That username is already taken');

    const passwordHash = await bcrypt.hash(body.password, 10);
    const { user, profile } = await dataStore.createUserWithProfile({
      username: body.username,
      email: body.email,
      passwordHash,
    });

    const token = signToken(user);
    res.status(201).json({ token, user, profile });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const body = loginSchema.parse(req.body);
    const userWithHash = await dataStore.findUserByEmail(body.email, true);
    if (!userWithHash) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const valid = await bcrypt.compare(body.password, userWithHash.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const { passwordHash: _ph, ...user } = userWithHash;
    const { profile, progress } = await dataStore.getProfileAndProgress(user._id);
    const token = signToken(user);

    res.json({ token, user, profile, progress });
  } catch (err) {
    next(err);
  }
}

export async function logout(_req, res) {
  res.json({ ok: true, message: 'Signed out' });
}

export async function refreshSession(req, res, next) {
  try {
    const { profile, progress } = await dataStore.getProfileAndProgress(req.user.id);
    res.json({ user: req.user, profile, progress });
  } catch (err) {
    next(err);
  }
}
