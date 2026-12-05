// Verifies the Bearer JWT and exposes the signed-in user. The role is read from the verified token.
import jwt from 'jsonwebtoken';
import { config } from '../config/env.mjs';
import { query } from '../db/pool.mjs';
import { forbidden, unauthenticated } from '../http/errors.mjs';

const algorithm = 'HS256';

export function signToken(user) {
  return jwt.sign({ name: user.name, role: user.role }, config.jwtSecret, {
    algorithm,
    subject: user.id,
    expiresIn: '24h',
  });
}

function readClaims(header) {
  const match = /^Bearer ([^\s]+)$/.exec(header ?? '');
  if (!match) return null;
  try {
    // algorithms pins HS256, so alg "none" and other algorithms are refused.
    return jwt.verify(match[1], config.jwtSecret, { algorithms: [algorithm] });
  } catch {
    return null;
  }
}

// Requires a valid token whose account still exists; sets req.user = { id, name, role }.
export async function authenticate(req, res, next) {
  const claims = readClaims(req.get('authorization'));
  if (!claims?.sub) throw unauthenticated();
  const { rows } = await query(
    'SELECT id, name, role FROM accounts WHERE id = $1',
    [claims.sub],
  );
  if (!rows.length || rows[0].role !== claims.role) throw unauthenticated();
  req.user = { id: rows[0].id, name: rows[0].name, role: claims.role };
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) throw forbidden(roles[0]);
    next();
  };
}
