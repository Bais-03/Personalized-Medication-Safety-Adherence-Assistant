import mongoose from 'mongoose';

const evidenceSourceSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 150 },
    url: { type: String, trim: true },
  },
  { _id: false }
);

const safetyRuleSchema = new mongoose.Schema(
  {
    ruleId: {
      type: String,
      required: [true, 'ruleId is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    ruleType: {
      type: String,
      required: [true, 'ruleType is required'],
      enum: [
        'interaction',
        'allergy',
        'duplicate-ingredient',
        'therapeutic-duplication',
        'condition',
      ],
      index: true,
    },
    involvedIngredients: {
      type: [String],
      default: [],
      set: (vals) => [...new Set(vals.map((v) => String(v).trim().toLowerCase()).filter(Boolean))],
    },
    conditions: {
      type: [String],
      default: [],
      set: (vals) => [...new Set(vals.map((v) => String(v).trim().toLowerCase()).filter(Boolean))],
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
    recommendedNextStep: {
      type: String,
      required: [true, 'Recommended next step is required'],
      trim: true,
    },
    evidenceSources: {
      type: [evidenceSourceSchema],
      default: [],
    },
    evidenceStatus: {
      type: String,
      enum: ['verified', 'provisional', 'unverified'],
      default: 'unverified',
      index: true,
    },
    reviewStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    datasetVersion: {
      type: String,
      trim: true,
      default: '1.0.0',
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

safetyRuleSchema.index({ involvedIngredients: 1 });
safetyRuleSchema.index({ conditions: 1 });
safetyRuleSchema.index({ ruleType: 1, reviewStatus: 1, evidenceStatus: 1 });

export const SafetyRule = mongoose.model('SafetyRule', safetyRuleSchema);
export default SafetyRule;
