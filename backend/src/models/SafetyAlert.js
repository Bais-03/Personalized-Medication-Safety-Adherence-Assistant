import mongoose from 'mongoose';

const safetyAlertSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      required: [true, 'patientId is required'],
      index: true,
    },
    patientMedicationIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PatientMedication',
      },
    ],
    safetyRuleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SafetyRule',
      default: null,
    },
    matchedRuleCode: {
      type: String,
      required: [true, 'Matched rule code is required'],
      trim: true,
    },
    severity: {
      type: String,
      required: [true, 'Severity is required'],
      enum: ['critical', 'major', 'moderate', 'minor'],
      index: true,
    },
    explanation: {
      type: String,
      required: [true, 'Explanation is required'],
      trim: true,
    },
    status: {
      type: String,
      enum: ['active', 'acknowledged', 'resolved', 'dismissed'],
      default: 'active',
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

safetyAlertSchema.index({ patientId: 1, status: 1, severity: 1 });
safetyAlertSchema.index({ patientId: 1, matchedRuleCode: 1 });

export const SafetyAlert = mongoose.model('SafetyAlert', safetyAlertSchema);
export default SafetyAlert;
