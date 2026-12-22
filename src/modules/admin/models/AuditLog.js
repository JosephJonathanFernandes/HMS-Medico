import mongoose from 'mongoose';

// Immutable trail of API mutations. Request bodies are never stored so
// passwords and clinical payloads cannot leak into the log.
const auditLogSchema = new mongoose.Schema(
  {
    actorId: { type: String, index: true },
    actorRole: { type: String },
    method: { type: String, required: true },
    path: { type: String, required: true, index: true },
    statusCode: { type: Number },
    requestId: { type: String },
    ip: { type: String }
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

auditLogSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.__v;
  return obj;
};

export default mongoose.model('AuditLog', auditLogSchema);
