import jwt from 'jsonwebtoken';

/**
 * Verifies a Bearer JWT (issued by whatever auth flow logs the user in) and
 * attaches the decoded identity as req.user. Expects a `sub` or `userId`
 * claim carrying the ClothingItem/Outfit owning user's id.
 */
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ success: false, error: 'Missing or malformed Authorization header' });
  }

  if (!process.env.JWT_SECRET) {
    console.error('[Auth] JWT_SECRET is not configured');
    return res.status(500).json({ success: false, error: 'Auth is not configured' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const userId = payload.sub || payload.userId;
    if (!userId) {
      return res.status(401).json({ success: false, error: 'Token payload is missing a user id' });
    }
    req.user = { id: userId };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }
}
