import { useEffect, useState } from 'react';
import { moodApi } from '../lib/api';

const MOOD_OPTIONS = [
  { value: 'very_low', label: 'Very Low', emoji: '\u{1F622}' },
  { value: 'low', label: 'Low', emoji: '\u{1F615}' },
  { value: 'neutral', label: 'Neutral', emoji: '\u{1F610}' },
  { value: 'good', label: 'Good', emoji: '\u{1F642}' },
  { value: 'great', label: 'Great', emoji: '\u{1F60A}' },
];

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function toDateInputValue(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function parseActivities(value) {
  return value
    .split(',')
    .map((activity) => activity.trim())
    .filter(Boolean);
}

export function Mood() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [mood, setMood] = useState('neutral');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [energyLevel, setEnergyLevel] = useState('');
  const [activitiesInput, setActivitiesInput] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);

  const fetchEntries = () => {
    setError('');
    moodApi
      .list({ limit: 50 })
      .then(({ data }) => setEntries(data.data.moodEntries))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load entries'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const resetForm = () => {
    setMood('neutral');
    setNotes('');
    setDate(new Date().toISOString().slice(0, 10));
    setEnergyLevel('');
    setActivitiesInput('');
    setSleepHours('');
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const payload = {
        mood,
        notes,
        activities: parseActivities(activitiesInput),
      };

      if (energyLevel) {
        payload.energyLevel = Number(energyLevel);
      }

      if (sleepHours !== '') {
        payload.sleepHours = Number(sleepHours);
      }

      if (editingId) {
        await moodApi.update(editingId, payload);
      } else {
        await moodApi.create({ ...payload, date });
      }

      resetForm();
      fetchEntries();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (entry) => {
    setMood(entry.mood);
    setNotes(entry.notes || '');
    setDate(toDateInputValue(entry.date));
    setEnergyLevel(entry.energyLevel ? String(entry.energyLevel) : '');
    setSleepHours(entry.sleepHours !== null && entry.sleepHours !== undefined ? String(entry.sleepHours) : '');
    setActivitiesInput((entry.activities || []).join(', '));
    setEditingId(entry._id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this mood entry?')) return;

    try {
      await moodApi.delete(id);
      fetchEntries();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete');
    }
  };

  const todayKey = new Date().toISOString().slice(0, 10);
  const todayEntry = entries.find((entry) => toDateInputValue(entry.date) === todayKey);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin w-10 h-10 border-2 border-brand-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-800">Mood tracking</h1>
          <p className="text-slate-600 mt-1">Log how you're feeling each day</p>
        </div>
        {!showForm && (
          <button
            onClick={() => (todayEntry ? handleEdit(todayEntry) : setShowForm(true))}
            className="px-4 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700"
          >
            {todayEntry ? 'Edit today' : 'Log mood'}
          </button>
        )}
      </div>

      {todayEntry && !showForm && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Today's mood is already logged. You can update it any time without creating a duplicate entry.
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl border border-slate-200 p-6 space-y-4"
        >
          <h3 className="font-semibold text-slate-800">{editingId ? 'Edit entry' : 'New entry'}</h3>
          {!editingId && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
                className="w-full max-w-xs px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500"
              />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Mood</label>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setMood(option.value)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                    mood === option.value
                      ? 'bg-brand-100 border-brand-500 text-brand-700'
                      : 'border-slate-200 text-slate-600 hover:border-slate-300'
                  }`}
                >
                  {option.emoji} {option.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Notes (optional)</label>
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500"
              placeholder="What's influencing your mood?"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Energy level</label>
              <select
                value={energyLevel}
                onChange={(event) => setEnergyLevel(event.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500"
              >
                <option value="">Not set</option>
                <option value="1">1 - Drained</option>
                <option value="2">2 - Low</option>
                <option value="3">3 - Steady</option>
                <option value="4">4 - Good</option>
                <option value="5">5 - Energized</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Activities</label>
              <input
                type="text"
                value={activitiesInput}
                onChange={(event) => setActivitiesInput(event.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500"
                placeholder="walk, journaling, meditation"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              💤 Sleep last night:{' '}
              <span className="font-bold text-brand-600">
                {sleepHours !== '' ? `${sleepHours}h` : 'Not set'}
              </span>
            </label>
            <input
              type="range"
              min="0"
              max="12"
              step="0.5"
              value={sleepHours !== '' ? sleepHours : 0}
              onChange={(event) => setSleepHours(event.target.value)}
              className="w-full accent-brand-600"
            />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>0h</span>
              <span>6h</span>
              <span>12h</span>
            </div>
            {sleepHours !== '' && (
              <button
                type="button"
                onClick={() => setSleepHours('')}
                className="text-xs text-slate-400 hover:text-slate-600 underline mt-1"
              >
                Clear sleep data
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-brand-600 text-white font-medium rounded-lg hover:bg-brand-700 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <h3 className="font-semibold text-slate-800 px-6 py-4 border-b border-slate-100">
          Recent entries
        </h3>
        {entries.length === 0 ? (
          <div className="p-8 text-center text-slate-500">No entries yet. Log your first mood above.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {entries.map((entry) => (
              <li
                key={entry._id}
                className="px-6 py-4 flex items-center justify-between hover:bg-slate-50"
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl">
                    {MOOD_OPTIONS.find((option) => option.value === entry.mood)?.emoji ?? '*'}
                  </span>
                  <div>
                    <p className="font-medium text-slate-800">
                      {MOOD_OPTIONS.find((option) => option.value === entry.mood)?.label ?? entry.mood}
                    </p>
                    <p className="text-sm text-slate-500">{formatDate(entry.date)}</p>
                    {(entry.energyLevel || entry.sleepHours !== null || entry.activities?.length > 0) && (
                      <p className="text-sm text-slate-500 mt-1">
                        {entry.energyLevel ? `Energy ${entry.energyLevel}/5` : ''}
                        {entry.sleepHours !== null && entry.sleepHours !== undefined ? ` · 💤 ${entry.sleepHours}h sleep` : ''}
                        {entry.activities?.length > 0 ? ` · ${entry.activities.join(', ')}` : ''}
                      </p>
                    )}
                    {entry.notes && (
                      <p className="text-sm text-slate-600 mt-1">{entry.notes}</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(entry)}
                    className="text-sm text-brand-600 hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(entry._id)}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
