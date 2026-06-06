/**
 * Mood controller - CRUD + analytics
 */
const MoodEntry = require('../models/MoodEntry');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const MOOD_SCORE = { very_low: 1, low: 2, neutral: 3, good: 4, great: 5 };

const toUtcDateKey = (value) => new Date(value).toISOString().slice(0, 10);

const differenceInDays = (startKey, endKey) => {
  const start = new Date(`${startKey}T00:00:00.000Z`);
  const end = new Date(`${endKey}T00:00:00.000Z`);
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
};

const calculateStreaks = (entries) => {
  if (entries.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const dateKeys = [...new Set(entries.map((entry) => toUtcDateKey(entry.date)))].sort();
  let bestStreak = 0;
  let runningStreak = 0;

  for (let index = 0; index < dateKeys.length; index += 1) {
    const previousKey = dateKeys[index - 1];
    const currentKey = dateKeys[index];

    if (previousKey && differenceInDays(previousKey, currentKey) === 1) {
      runningStreak += 1;
    } else {
      runningStreak = 1;
    }

    bestStreak = Math.max(bestStreak, runningStreak);
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  const yesterday = new Date();
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const yesterdayKey = yesterday.toISOString().slice(0, 10);
  const lastEntryKey = dateKeys[dateKeys.length - 1];

  if (![todayKey, yesterdayKey].includes(lastEntryKey)) {
    return { currentStreak: 0, bestStreak };
  }

  let currentStreak = 1;
  for (let index = dateKeys.length - 1; index > 0; index -= 1) {
    if (differenceInDays(dateKeys[index - 1], dateKeys[index]) === 1) {
      currentStreak += 1;
      continue;
    }

    break;
  }

  return { currentStreak, bestStreak };
};

const buildWeeklySummary = (entries, endDate) => {
  const trailingStart = new Date(endDate);
  trailingStart.setUTCDate(trailingStart.getUTCDate() - 6);
  trailingStart.setUTCHours(0, 0, 0, 0);

  const weeklyEntries = entries.filter((entry) => {
    const entryDate = new Date(entry.date);
    return entryDate >= trailingStart && entryDate <= endDate;
  });

  const moodScoreTotal = weeklyEntries.reduce((sum, entry) => sum + (MOOD_SCORE[entry.mood] || 3), 0);
  const energyEntries = weeklyEntries.filter((entry) => typeof entry.energyLevel === 'number');
  const energyTotal = energyEntries.reduce((sum, entry) => sum + entry.energyLevel, 0);
  const activityCounts = weeklyEntries.reduce((counts, entry) => {
    for (const activity of entry.activities || []) {
      const normalized = activity.trim();
      if (!normalized) continue;
      counts[normalized] = (counts[normalized] || 0) + 1;
    }
    return counts;
  }, {});

  const topActivities = Object.entries(activityCounts)
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .slice(0, 5)
    .map(([activity, count]) => ({ activity, count }));

  return {
    startDate: trailingStart,
    endDate,
    entryCount: weeklyEntries.length,
    averageMoodScore: weeklyEntries.length ? Math.round((moodScoreTotal / weeklyEntries.length) * 10) / 10 : null,
    averageEnergyLevel: energyEntries.length ? Math.round((energyTotal / energyEntries.length) * 10) / 10 : null,
    topActivities,
  };
};

/**
 * @route   POST /api/v1/mood
 * @body    { date?, mood, notes?, energyLevel?, activities? }
 * @desc    Create mood entry for a day. Date defaults to today.
 */
const createMood = asyncHandler(async (req, res) => {
  const { date, mood, notes, energyLevel, activities, sleepHours } = req.body;
  const entryDate = date ? new Date(date) : new Date();
  entryDate.setUTCHours(0, 0, 0, 0);

  const existingEntry = await MoodEntry.findOne({
    user: req.user._id,
    date: entryDate,
  });

  if (existingEntry) {
    throw new ApiError(400, 'Mood entry already exists for this date');
  }

  const entry = await MoodEntry.create({
    user: req.user._id,
    date: entryDate,
    mood,
    notes: notes || '',
    energyLevel: energyLevel || null,
    sleepHours: sleepHours !== undefined ? sleepHours : null,
    activities: activities || [],
  });

  res.status(201).json({
    status: 'success',
    data: { moodEntry: entry },
  });
});

/**
 * @route   GET /api/v1/mood
 * @query   startDate, endDate, page, limit
 * @desc    List mood entries for user with optional date range
 */
const listMoods = asyncHandler(async (req, res) => {
  const { startDate, endDate, page = 1, limit = 30 } = req.query;

  const filter = { user: req.user._id };

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) {
      const end = new Date(endDate);
      end.setUTCHours(23, 59, 59, 999);
      filter.date.$lte = end;
    }
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [entries, total] = await Promise.all([
    MoodEntry.find(filter).sort({ date: -1 }).skip(skip).limit(Number(limit)).lean(),
    MoodEntry.countDocuments(filter),
  ]);

  res.json({
    status: 'success',
    data: {
      moodEntries: entries,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit)),
      },
    },
  });
});

/**
 * @route   GET /api/v1/mood/analytics
 * @query   startDate, endDate (default: last 30 days)
 * @desc    Mood distribution and trends for charts
 */
const getAnalytics = asyncHandler(async (req, res) => {
  const { startDate, endDate } = req.query;

  const end = endDate ? new Date(endDate) : new Date();
  const start = startDate ? new Date(startDate) : new Date(end);
  start.setDate(start.getDate() - 30);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(23, 59, 59, 999);

  const matchStage = {
    user: req.user._id,
    date: { $gte: start, $lte: end },
  };
  const allEntries = await MoodEntry.find({ user: req.user._id })
    .select('date mood energyLevel activities')
    .sort({ date: 1 })
    .lean();

  // Distribution: count by mood
  const distribution = await MoodEntry.aggregate([
    { $match: matchStage },
    { $group: { _id: '$mood', count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);

  // Daily trend: entries per day for line chart
  const dailyTrend = await MoodEntry.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$date' } },
        mood: { $first: '$mood' },
        count: { $sum: 1 },
        sleepHours: { $first: '$sleepHours' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Average mood score (1-5) for period
  const distMap = Object.fromEntries(distribution.map((d) => [d._id, d.count]));
  let sum = 0;
  let totalEntries = 0;
  for (const [mood, count] of Object.entries(distMap)) {
    sum += (MOOD_SCORE[mood] || 3) * count;
    totalEntries += count;
  }
  const averageScore = totalEntries > 0 ? Math.round((sum / totalEntries) * 10) / 10 : null;
  const { currentStreak, bestStreak } = calculateStreaks(allEntries);
  const weeklySummary = buildWeeklySummary(allEntries, end);

  res.json({
    status: 'success',
    data: {
      period: { startDate: start, endDate: end },
      distribution: distribution.map((d) => ({
        mood: d._id,
        label: MoodEntry.getMoodLabel(d._id),
        count: d.count,
      })),
      dailyTrend: dailyTrend.map((d) => ({
        date: d._id,
        mood: d.mood,
        label: MoodEntry.getMoodLabel(d.mood),
        sleepHours: d.sleepHours,
      })),
      averageMoodScore: averageScore,
      totalEntries,
      currentStreak,
      bestStreak,
      weeklySummary,
    },
  });
});

/**
 * @route   GET /api/v1/mood/:id
 */
const getMoodById = asyncHandler(async (req, res) => {
  const entry = await MoodEntry.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!entry) {
    throw new ApiError(404, 'Mood entry not found');
  }

  res.json({
    status: 'success',
    data: { moodEntry: entry },
  });
});

/**
 * @route   PATCH /api/v1/mood/:id
 * @body    { mood?, notes?, energyLevel?, activities? }
 */
const updateMood = asyncHandler(async (req, res) => {
  const { mood, notes, energyLevel, activities, sleepHours } = req.body;

  const entry = await MoodEntry.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!entry) {
    throw new ApiError(404, 'Mood entry not found');
  }

  if (mood !== undefined) entry.mood = mood;
  if (notes !== undefined) entry.notes = notes;
  if (energyLevel !== undefined) entry.energyLevel = energyLevel;
  if (activities !== undefined) entry.activities = activities;
  if (sleepHours !== undefined) entry.sleepHours = sleepHours;

  await entry.save();

  res.json({
    status: 'success',
    data: { moodEntry: entry },
  });
});

/**
 * @route   DELETE /api/v1/mood/:id
 */
const deleteMood = asyncHandler(async (req, res) => {
  const result = await MoodEntry.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!result) {
    throw new ApiError(404, 'Mood entry not found');
  }

  res.json({ status: 'success', message: 'Mood entry deleted' });
});

module.exports = {
  createMood,
  listMoods,
  getAnalytics,
  getMoodById,
  updateMood,
  deleteMood,
};
