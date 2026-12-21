import mongoose from 'mongoose';

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const prescriberSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, maxlength: 120 },
    specialty: { type: String, trim: true, maxlength: 100 },
    clinic: { type: String, trim: true, maxlength: 150 },
    contact: { type: String, trim: true, maxlength: 60 },
  },
  { _id: false }
);

const patientMedicationSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PatientProfile',
      required: [true, 'patientId is required'],
      index: true,
    },
    medicationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medication',
      required: [true, 'medicationId is required'],
      index: true,
    },
    prescribedDosage: {
      type: String,
      required: [true, 'Prescribed dosage is required'],
      trim: true,
      maxlength: 80,
    },
    frequency: {
      type: String,
      trim: true,
      default: 'Once daily',
      maxlength: 80,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
      validate: {
        validator(val) {
          return !val || !this.startDate || val >= this.startDate;
        },
        message: 'endDate must be on or after startDate',
      },
    },
    timings: {
      type: [String],
      required: [true, 'At least one scheduled timing is required'],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) && arr.length > 0 && arr.every((t) => TIME_PATTERN.test(t)),
        message: 'timings must contain valid HH:mm strings',
      },
    },
    days: {
      type: [String],
      enum: VALID_DAYS,
      default: VALID_DAYS,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one day of the week must be selected',
      },
    },
    foodInstructions: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    prescriber: {
      type: prescriberSchema,
      default: undefined,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
    stockDaysLeft: {
      type: Number,
      default: 30,
      min: 0,
    },
    refillReminded: {
      type: Boolean,
      default: false,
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

patientMedicationSchema.index({ patientId: 1, active: 1 });
patientMedicationSchema.index({ patientId: 1, medicationId: 1 });

export const PatientMedication = mongoose.model('PatientMedication', patientMedicationSchema);
export default PatientMedication;
