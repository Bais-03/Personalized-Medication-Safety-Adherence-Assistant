import mongoose from 'mongoose';

const permissionsSchema = new mongoose.Schema(
  {
    shareMedications: { type: Boolean, default: true },
    shareAdherence: { type: Boolean, default: true },
    shareMissedDose: { type: Boolean, default: true },
    shareSafetyAlerts: { type: Boolean, default: false },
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
      required: [true, 'Relationship is required'],
      trim: true,
      maxlength: 60,
    },
    permissions: {
      type: permissionsSchema,
      default: () => ({}),
    },
    notificationPreferences: {
      type: notificationPreferencesSchema,
      default: () => ({}),
    },
    invitationStatus: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'paused', 'revoked'],
      default: 'pending',
      index: true,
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
  }
);

caregiverSchema.index({ patientId: 1, email: 1 }, { unique: true });

export const Caregiver = mongoose.model('Caregiver', caregiverSchema);
export default Caregiver;
