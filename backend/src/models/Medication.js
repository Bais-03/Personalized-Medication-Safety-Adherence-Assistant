import mongoose from 'mongoose';

const sourceMetadataSchema = new mongoose.Schema(
  {
    source: { type: String, trim: true, default: 'catalog' },
    externalId: { type: String, trim: true },
    datasetVersion: { type: String, trim: true },
    importedAt: { type: Date },
  },
  { _id: false }
);

const medicationSchema = new mongoose.Schema(
  {
    canonicalId: {
      type: String,
      required: [true, 'Canonical medicine identifier is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    brandName: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    genericName: {
      type: String,
      required: [true, 'Generic name is required'],
      trim: true,
      maxlength: 150,
    },
    activeIngredients: {
      type: [String],
      required: [true, 'At least one active ingredient is required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'activeIngredients must contain at least one ingredient',
      },
      set: (vals) => [...new Set(vals.map((v) => String(v).trim().toLowerCase()).filter(Boolean))],
    },
    strength: {
      type: String,
      trim: true,
    },
    availableStrengths: {
      type: [String],
      default: [],
    },
    dosageForm: {
      type: String,
      trim: true,
      default: 'tablet',
    },
    route: {
      type: String,
      trim: true,
      default: 'oral',
    },
    therapeuticClasses: {
      type: [String],
      default: [],
      set: (vals) => [...new Set(vals.map((v) => String(v).trim()).filter(Boolean))],
    },
    sourceMetadata: {
      type: sourceMetadataSchema,
      default: () => ({ source: 'catalog' }),
    },
    reviewStatus: {
      type: String,
      enum: ['pending', 'reviewed', 'approved', 'deprecated'],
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

medicationSchema.index({ genericName: 1, brandName: 1 });
medicationSchema.index({ activeIngredients: 1 });
medicationSchema.index({ therapeuticClasses: 1 });

export const Medication = mongoose.model('Medication', medicationSchema);
export default Medication;
