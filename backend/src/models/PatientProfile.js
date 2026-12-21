import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 100 },
    relationship: { type: String, trim: true, maxlength: 60 },
    phone: { type: String, trim: true, maxlength: 30 },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid emergency contact email'],
    },
  },
  { _id: false }
);

const medicalConditionSchema = new mongoose.Schema(
  {
    conditionId: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 80,
      default: null,
    },
    name: {
      type: String,
      required: [true, 'Condition name is required'],
      trim: true,
      maxlength: 150,
    },
    diagnosedDate: {
      type: Date,
      default: null,
      validate: {
        validator(val) {
          return !val || val <= new Date();
        },
        message: 'Diagnosed date cannot be in the future',
      },
    },
    status: {
      type: String,
      enum: ['active', 'resolved', 'managed', 'in_remission'],
      default: 'active',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

const allergySchema = new mongoose.Schema(
  {
    substanceId: {
      type: String,
      required: [true, 'Substance or medication identifier is required'],
      trim: true,
      lowercase: true,
      maxlength: 100,
    },
    substanceName: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    category: {
      type: String,
      enum: ['medication', 'drug_class', 'food', 'environmental', 'other'],
      default: 'medication',
    },
    reactionDescription: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe', 'life_threatening', 'unknown'],
      default: 'unknown',
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'patient_reported', 'clinician_verified', 'refuted'],
      default: 'patient_reported',
    },
    source: {
      type: String,
      enum: ['patient', 'caregiver', 'clinician', 'ehr', 'other'],
      default: 'patient',
    },
  },
  { timestamps: true }
);

const patientProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
      unique: true,
    },
    dateOfBirth: {
      type: Date,
      validate: {
        validator(val) {
          return !val || val <= new Date();
        },
        message: 'Date of birth cannot be in the future',
      },
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer_not_to_say'],
      lowercase: true,
      trim: true,
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'unknown'],
      default: 'unknown',
    },
    allergies: {
      type: [allergySchema],
      default: [],
    },
    medicalConditions: {
      type: [medicalConditionSchema],
      default: [],
    },
    emergencyContact: {
      type: emergencyContactSchema,
      default: undefined,
    },
    timezone: {
      type: String,
      trim: true,
      default: 'UTC',
    },
    authorizedClinicians: [
      {
        clinicianUserId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        status: {
          type: String,
          enum: ['active', 'revoked'],
          default: 'active',
        },
        grantedAt: { type: Date, default: Date.now },
        revokedAt: { type: Date, default: null },
      },
    ],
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

patientProfileSchema.index({ 'allergies.substanceId': 1 });
patientProfileSchema.index({ 'medicalConditions.conditionId': 1 });

export const PatientProfile = mongoose.model('PatientProfile', patientProfileSchema);
export default PatientProfile;
