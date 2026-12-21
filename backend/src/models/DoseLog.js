import mongoose from 'mongoose';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

const doseLogSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      required: [true, 'patientId is required'],
      index: true,
    },
    patientMedicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientMedication',
      required: [true, 'patientMedicationId is required'],
      index: true,
    },
    scheduledDate: {
      type: String,
      required: [true, 'scheduledDate is required'],
      match: [DATE_PATTERN, 'scheduledDate must be in YYYY-MM-DD format'],
      index: true,
    },
    scheduledTime: {
      type: String,
      required: [true, 'scheduledTime is required'],
      match: [TIME_PATTERN, 'scheduledTime must be in HH:mm format'],
    },
    status: {
      type: String,
      enum: {
        values: ['pending', 'taken', 'missed', 'skipped'],
        message: 'Status must be pending, taken, missed, or skipped',
      },
      default: 'pending',
      index: true,
    },
    actualTakenTime: {
      type: Date,
      default: null,
    },
    recordedAt: {
      type: Date,
      default: Date.now,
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

doseLogSchema.index(
  { patientId: 1, patientMedicationId: 1, scheduledDate: 1, scheduledTime: 1 },
  { unique: true }
);
doseLogSchema.index({ patientId: 1, scheduledDate: -1, status: 1 });

export const DoseLog = mongoose.model('DoseLog', doseLogSchema);
export default DoseLog;
