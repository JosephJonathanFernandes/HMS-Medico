import AuditLog from '../models/AuditLog.js';
import { dbReady } from '../../../config/db.js';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Records successful and failed mutations after the response is sent. Mount it
// on /api before the routers; req.user is populated by verifyToken by the time
// the finish event fires.
export const auditMutations = (req, res, next) => {
  if (!MUTATING_METHODS.has(req.method)) return next();

  res.on('finish', () => {
    if (!req.user || !dbReady()) return;

    AuditLog.create({
      actorId: String(req.user.id),
      actorRole: req.user.role,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      requestId: req.requestId,
      ip: req.ip
    }).catch((error) => {
      console.error('Audit log write failed:', error.message);
    });
  });

  next();
};

export default auditMutations;
