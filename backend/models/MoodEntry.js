
const mongoose = require('mongoose');

const MOOD_VALUES = ['very_low', 'low', 'neutral', 'good', 'great'];
const MOOD_LABELS = {
  very_low: 'Very Low',
  low: 'Low',
  neutral: 'Neutral',
  good: 'Good',
  great: 'Great',
};

const moodEntrySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    mood: {
      type: String,
      required: [true, 'Mood value is required'],
      enum: {
        values: MOOD_VALUES,
        message: `Mood must be one of: ${MOOD_VALUES.join(', ')}`,
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1500, 'Notes cannot exceed 1500 characters'],
      default: '',
    },
    energyLevel: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    sleepHours: {
      type: Number,
      min: 0,
      max: 24,
      default: null,
    },
    activities: [
      {
        type: String,
        trim: true,
        maxlength: 60,
      },
    ],
  },
  {
    timestamps: true,
  }
);

moodEntrySchema.index({ user: 1, date: -1 });

moodEntrySchema.index({ user: 1, date: 1 }, { unique: true });

moodEntrySchema.index({ date: -1, mood: 1 });


moodEntrySchema.statics.getMoodLabel = function (mood) {
  return MOOD_LABELS[mood] || mood;
};

moodEntrySchema.statics.MOOD_VALUES = MOOD_VALUES;
moodEntrySchema.statics.MOOD_LABELS = MOOD_LABELS;

moodEntrySchema.pre('save', function (next) {
  if (this.isModified('date') && this.date) {
    const d = new Date(this.date);
    d.setUTCHours(0, 0, 0, 0);
    this.date = d;
  }
  next();
});

module.exports = mongoose.model('MoodEntry', moodEntrySchema);
