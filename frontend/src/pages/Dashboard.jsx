import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { moodApi } from '../lib/api';
import { exportMoodCsv } from '../lib/exportCsv';
import {
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  ComposedChart,
  Legend,
} from 'recharts';

const MOOD_SCORE = { very_low: 1, low: 2, neutral: 3, good: 4, great: 5 };

const MOOD_COLORS = {
  very_low: '#ef4444',
  low: '#f97316',
  neutral: '#eab308',
  good: '#22c55e',
  great: '#14b8a6',
};

/** Animated count-up for stat numbers */
function AnimatedCount({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (!value) return;
    const target = Number(value);
    const duration = 600;
    const steps = 30;
    const step = target / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += step;
      if (current >= target) {
        setDisplay(target);
        clearInterval(timer);
      } else {
        setDisplay(Math.round(current * 10) / 10);
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [value]);
  return <span>{display}</span>;
}

export function Dashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [allEntries, setAllEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      moodApi.analytics(),
      moodApi.list({ limit: 100 }),
    ])
      .then(([analyticsRes, listRes]) => {
        setAnalytics(analyticsRes.data.data);
        setAllEntries(listRes.data.data.moodEntries || []);
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-40" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-4 h-24" />
          ))}
        </div>
        <div className="h-64 bg-slate-200 rounded-xl" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-amber-800">
        {error}
      </div>
    );
  }

  const distribution = analytics?.distribution || [];
  const dailyTrend = analytics?.dailyTrend || [];
  const weeklySummary = analytics?.weeklySummary || {
    entryCount: 0,
    averageMoodScore: null,
    averageEnergyLevel: null,
    topActivities: [],
  };
  const hasData = distribution.length > 0;

  // Build sleep vs mood chart data (last 14 days with sleep data)
  const sleepMoodData = dailyTrend
    .slice(-14)
    .map((day) => ({
      date: day.date,
      mood: MOOD_SCORE[day.mood] ?? 3,
      sleep: day.sleepHours ?? null,
    }))
    .filter((d) => d.sleep !== null);

  const hasSleepData = sleepMoodData.length > 0;

  return (
    <div className="space-y-8">
      {/* Header + Export */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800">Dashboard</h1>
          <p className="text-slate-600 mt-1">Your mood insights over the last 30 days</p>
        </div>
        {hasData && (
          <button
            onClick={() => exportMoodCsv(allEntries)}
            className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-medium text-sm transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export CSV
          </button>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Current streak</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            <AnimatedCount value={analytics?.currentStreak ?? 0} />
          </p>
          <p className="text-sm text-slate-500 mt-1">consecutive days</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Best streak</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            <AnimatedCount value={analytics?.bestStreak ?? 0} />
          </p>
          <p className="text-sm text-slate-500 mt-1">best run so far</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Weekly mood avg</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            {weeklySummary.averageMoodScore ?? '--'}
          </p>
          <p className="text-sm text-slate-500 mt-1">last 7 days</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <p className="text-sm text-slate-500">Weekly energy avg</p>
          <p className="mt-2 text-3xl font-bold text-slate-800">
            {weeklySummary.averageEnergyLevel ?? '--'}
          </p>
          <p className="text-sm text-slate-500 mt-1">last 7 days</p>
        </div>
      </div>

      {!hasData ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
          <p className="text-slate-600">No mood entries yet.</p>
          <Link
            to="/mood"
            className="inline-block mt-4 px-4 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700"
          >
            Log your first mood
          </Link>
        </div>
      ) : (
        <>
          {/* Mood distribution + trend */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-800 mb-4">Mood distribution</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={distribution}
                      dataKey="count"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ mood, count }) => `${mood}: ${count}`}
                    >
                      {distribution.map((entry, index) => (
                        <Cell key={index} fill={MOOD_COLORS[entry.mood] || '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-800 mb-4">Mood trend (last 14 days)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={dailyTrend.slice(-14).map((day) => ({
                      ...day,
                      score: MOOD_SCORE[day.mood] ?? 3,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[1, 5]} tick={{ fontSize: 11 }} />
                    <Tooltip
                      formatter={(_, __, details) => details.payload.label}
                      labelFormatter={(label) => label}
                    />
                    <Line type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Sleep vs Mood chart */}
          {hasSleepData && (
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <h3 className="font-semibold text-slate-800 mb-1">💤 Sleep vs Mood</h3>
              <p className="text-xs text-slate-500 mb-4">Correlation between hours of sleep and mood score (last 14 days with sleep data)</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={sleepMoodData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="mood" domain={[1, 5]} tick={{ fontSize: 11 }} label={{ value: 'Mood', angle: -90, position: 'insideLeft', fontSize: 11 }} />
                    <YAxis yAxisId="sleep" orientation="right" domain={[0, 12]} tick={{ fontSize: 11 }} label={{ value: 'Sleep (h)', angle: 90, position: 'insideRight', fontSize: 11 }} />
                    <Tooltip />
                    <Legend />
                    <Line yAxisId="mood" type="monotone" dataKey="mood" stroke="#0ea5e9" strokeWidth={2} dot={{ r: 4 }} name="Mood score" />
                    <Line yAxisId="sleep" type="monotone" dataKey="sleep" stroke="#8b5cf6" strokeWidth={2} dot={{ r: 4 }} strokeDasharray="5 5" name="Sleep (h)" />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Summary row */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-600">Average mood score</p>
              <p className="text-2xl font-bold text-slate-800">{analytics.averageMoodScore ?? '--'}</p>
              <p className="text-xs text-slate-500 mt-1">1 = Very Low, 5 = Great</p>
            </div>
            <div className="text-right text-slate-600">
              <p className="text-sm">Total entries</p>
              <p className="text-xl font-semibold">{analytics.totalEntries}</p>
            </div>
            <Link
              to="/mood"
              className="px-4 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700"
            >
              Add mood
            </Link>
          </div>

          {/* Weekly summary */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h3 className="font-semibold text-slate-800">Weekly summary</h3>
                <p className="text-sm text-slate-500 mt-1">
                  {weeklySummary.entryCount} entries over the trailing 7 days
                </p>
              </div>
              <div className="text-sm text-slate-500">
                <p className="font-medium text-slate-700">Top activities</p>
                <p className="mt-1">
                  {weeklySummary.topActivities.length > 0
                    ? weeklySummary.topActivities.map((a) => `${a.activity} (${a.count})`).join(', ')
                    : 'No activity tags yet'}
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
