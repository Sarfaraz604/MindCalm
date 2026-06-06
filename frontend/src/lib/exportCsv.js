/**
 * Export mood entries to a downloadable CSV file.
 * @param {Array} entries - Array of mood entry objects
 */
export function exportMoodCsv(entries) {
  const MOOD_LABELS = {
    very_low: 'Very Low',
    low: 'Low',
    neutral: 'Neutral',
    good: 'Good',
    great: 'Great',
  };

  const headers = ['Date', 'Mood', 'Energy Level (1-5)', 'Sleep Hours', 'Activities', 'Notes'];

  const rows = entries.map((entry) => {
    const date = new Date(entry.date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const mood = MOOD_LABELS[entry.mood] || entry.mood;
    const energy = entry.energyLevel ?? '';
    const sleep = entry.sleepHours ?? '';
    const activities = (entry.activities || []).join('; ');
    // Escape double quotes inside notes
    const notes = `"${(entry.notes || '').replace(/"/g, '""')}"`;
    return [date, mood, energy, sleep, `"${activities}"`, notes].join(',');
  });

  const csvContent = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `mindease-moods-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
