import mongoose from 'mongoose';

export const RELATIONSHIP_TYPES = ['parent', 'child', 'spouse', 'relative', 'other'];
export const INVITATION_STATUSES = ['pending', 'accepted', 'rejected', 'revoked'];

const permissionsSchema = new mongoose.Schema(
  {
    viewMedicationList: { type: Boolean, default: true },
    viewMedicationSchedule: { type: Boolean, default: true },
    viewDoseStatus: { type: Boolean, default: true },
    viewSafetyAlerts: { type: Boolean, default: false },
    viewAdherenceReports: { type: Boolean, default: true },
    receiveUpcomingDoseNotifications: { type: Boolean, default: true },
    receiveMissedDoseNotifications: { type: Boolean, default: true },
  },
  { _id: false }
);

const notificationPreferencesSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: true },
    notifyAfterMinutes: {
      type: Number,
      enum: [5, 15, 30, 60, 120],
      default: 30,
    },
    channels: {
      type: [String],
      enum: ['email', 'in_app', 'sms'],
      default: ['email', 'in_app'],
    },
  },
  { _id: false }
);

const caregiverSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      required: [true, 'patientId is required'],
      index: true,
    },
    caregiverUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Caregiver name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, 'Caregiver email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid caregiver email'],
    },
    relationship: {
      type: String,
      required: [true, 'Relationship type is required'],
      lowercase: true,
      trim: true,
      enum: {
        values: RELATIONSHIP_TYPES,
        message: 'Relationship must be parent, child, spouse, relative, or other',
      },
    },
    invitationStatus: {
      type: String,
      enum: {
        values: INVITATION_STATUSES,
        message: 'Invitation status must be pending, accepted, rejected, or revoked',
      },
      default: 'pending',
      index: true,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    permissions: {
      type: permissionsSchema,
      default: () => ({}),
    },
    notificationPreferences: {
      type: notificationPreferencesSchema,
      default: () => ({}),
    },
    invitedAt: {
      type: Date,
      default: Date.now,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Prevent duplicate active or pending caregiver relationships for the same patient & email
caregiverSchema.index(
  { patientId: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: {
      invitationStatus: { $in: ['pending', 'accepted'] },
    },
  }
);

// Prevent duplicate active or pending relationships for the same patient & linked caregiver user
caregiverSchema.index(
  { patientId: 1, caregiverUserId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      caregiverUserId: { $type: 'objectId' },
      invitationStatus: { $in: ['pending', 'accepted'] },
    },
  }
);

caregiverSchema.index({ caregiverUserId: 1, invitationStatus: 1, active: 1 });
caregiverSchema.index({ email: 1, invitationStatus: 1 });

caregiverSchema.methods.isAccessActive = function isAccessActive() {
  return this.invitationStatus === 'accepted' && this.active === true;
};

caregiverSchema.methods.hasPermission = function hasPermission(permissionKey) {
  if (!this.isAccessActive()) return false;
  if (!permissionKey) return true;
  return this.permissions?.[permissionKey] === true;
};

caregiverSchema.methods.acceptInvitation = function acceptInvitation(caregiverUserId) {
  if (this.invitationStatus === 'revoked') {
    throw new Error('Cannot accept a revoked invitation');
  }
  if (caregiverUserId) {
    this.caregiverUserId = caregiverUserId;
  }
  this.invitationStatus = 'accepted';
  this.active = true;
  this.acceptedAt = new Date();
  this.revokedAt = null;
  return this;
};

caregiverSchema.methods.rejectInvitation = function rejectInvitation() {
  if (this.invitationStatus === 'revoked') {
    throw new Error('Cannot reject a revoked invitation');
  }
  this.invitationStatus = 'rejected';
  this.active = false;
  return this;
};

caregiverSchema.methods.revokeRelationship = function revokeRelationship() {
  this.invitationStatus = 'revoked';
  this.active = false;
  this.revokedAt = new Date();
  return this;
};

export const Caregiver = mongoose.model('Caregiver', caregiverSchema);
export default Caregiver;
