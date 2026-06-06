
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
    // Date of the mood entry (stored as start-of-day UTC for consistency)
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
    // Optional: energy level 1-5 for richer analytics
    energyLevel: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    // Optional: hours of sleep the previous night (0–24)
    sleepHours: {
      type: Number,
      min: 0,
      max: 24,
      default: null,
    },
    // Optional: activities that may have influenced mood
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

// -----------------------------------------
// Compound indexes for common query patterns
// -----------------------------------------
// Primary: fetch user's entries for date range
moodEntrySchema.index({ user: 1, date: -1 });

// Enforce one mood entry per user per day (business rule)
moodEntrySchema.index({ user: 1, date: 1 }, { unique: true });

// For analytics: aggregate by mood across users (admin/reporting)
moodEntrySchema.index({ date: -1, mood: 1 });

// -----------------------------------------
// Static helpers
// -----------------------------------------

/**
 * Get mood label for display
 * @param {string} mood - Mood value
 * @returns {string}
 */
moodEntrySchema.statics.getMoodLabel = function (mood) {
  return MOOD_LABELS[mood] || mood;
};

/**
 * Get all valid mood values
 */
moodEntrySchema.statics.MOOD_VALUES = MOOD_VALUES;
moodEntrySchema.statics.MOOD_LABELS = MOOD_LABELS;

// -----------------------------------------
// Virtual for start-of-day normalization
// Ensures "date" is always stored as midnight UTC for the user's entry day
// -----------------------------------------
moodEntrySchema.pre('save', function (next) {
  if (this.isModified('date') && this.date) {
    const d = new Date(this.date);
    d.setUTCHours(0, 0, 0, 0);
    this.date = d;
  }
  next();
});

module.exports = mongoose.model('MoodEntry', moodEntrySchema);
