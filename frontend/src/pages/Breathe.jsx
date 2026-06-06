import { useState, useEffect } from 'react';

const TECHNIQUES = [
  {
    id: 'box',
    label: 'Box Breathing',
    description: 'Used by Navy SEALs to reduce stress and improve focus',
    phases: [
      { name: 'Inhale', duration: 4, color: '#0ea5e9' },
      { name: 'Hold', duration: 4, color: '#8b5cf6' },
      { name: 'Exhale', duration: 4, color: '#10b981' },
      { name: 'Hold', duration: 4, color: '#f59e0b' },
    ],
  },
  {
    id: '478',
    label: '4-7-8 Breathing',
    description: 'Promotes sleep and reduces anxiety fast',
    phases: [
      { name: 'Inhale', duration: 4, color: '#0ea5e9' },
      { name: 'Hold', duration: 7, color: '#8b5cf6' },
      { name: 'Exhale', duration: 8, color: '#10b981' },
    ],
  },
  {
    id: 'calm',
    label: 'Deep Calm',
    description: 'Gentle long exhale to activate rest mode',
    phases: [
      { name: 'Inhale', duration: 5, color: '#0ea5e9' },
      { name: 'Exhale', duration: 7, color: '#10b981' },
    ],
  },
];

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function Breathe() {
  const [techniqueId, setTechniqueId] = useState('box');
  const [running, setRunning] = useState(false);
  const [phaseState, setPhaseState] = useState({ index: 0, elapsed: 0, cycles: 0 });
  const [sessionSeconds, setSessionSeconds] = useState(0);

  const technique = TECHNIQUES.find((t) => t.id === techniqueId);
  const phase = technique.phases[phaseState.index];
  const phaseDuration = phase.duration;
  const progress = phaseState.elapsed / phaseDuration;

  const isInhale = phase.name === 'Inhale';
  const isExhale = phase.name === 'Exhale';
  const heartScale = isInhale
    ? 0.75 + 0.6 * progress
    : isExhale
    ? 1.35 - 0.6 * progress
    : 1.35;

  useEffect(() => {
    if (!running) {
      return;
    }

    const intervalId = setInterval(() => {
      setPhaseState((current) => {
        const currentPhase = technique.phases[current.index];
        const nextElapsed = current.elapsed + 1;

        if (nextElapsed >= currentPhase.duration) {
          const nextIndex = (current.index + 1) % technique.phases.length;
          return {
            index: nextIndex,
            elapsed: 0,
            cycles: current.cycles + (nextIndex === 0 ? 1 : 0),
          };
        }

        return { ...current, elapsed: nextElapsed };
      });

      setSessionSeconds((s) => s + 1);
    }, 1000);

    return () => clearInterval(intervalId);
  }, [running, technique]);

  const handleStart = () => {
    setRunning(true);
  };

  const handleStop = () => {
    setRunning(false);
    setPhaseState((current) => ({ ...current, index: 0, elapsed: 0 }));
  };

  const handleChangeTechnique = (id) => {
    setRunning(false);
    setPhaseState({ index: 0, elapsed: 0, cycles: 0 });
    setSessionSeconds(0);
    setTechniqueId(id);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-8 rounded-3xl border border-white/40 bg-white/85 p-5 shadow-2xl backdrop-blur-md sm:p-8">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-800">Guided Breathing</h1>
        <p className="text-slate-600 mt-1">Breathe with the heart. Let go of tension.</p>
      </div>

      {/* Technique selector */}
      <div className="flex flex-wrap gap-2">
        {TECHNIQUES.map((t) => (
          <button
            key={t.id}
            onClick={() => handleChangeTechnique(t.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium border transition-colors ${
              t.id === techniqueId
                ? 'bg-brand-600 text-white border-brand-600'
                : 'bg-white text-slate-600 border-slate-200 hover:border-brand-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="text-sm text-slate-500 -mt-4">{technique.description}</p>

      {/* Breathing heart */}
      <div className="flex flex-col items-center gap-6 py-6">
        <div
          className="relative flex items-center justify-center transition-all"
          style={{
            width: 240,
            height: 220,
            transform: `scale(${heartScale})`,
            transition: 'transform 1s linear',
          }}
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full overflow-visible"
            viewBox="0 0 240 220"
          >
            <path
              d="M120 207C101 190 37 151 20 103C5 61 28 24 68 20C91 18 109 31 120 49C131 31 149 18 172 20C212 24 235 61 220 103C203 151 139 190 120 207Z"
              fill={`${phase.color}18`}
              stroke={phase.color}
              strokeWidth="6"
              style={{
                filter: running ? `drop-shadow(0 0 24px ${phase.color}88)` : 'none',
                transition: 'fill 0.5s ease, stroke 0.5s ease, filter 0.5s ease',
              }}
            />
            <path
              d="M120 190C99 171 52 140 38 99C28 69 44 42 72 39C94 37 111 52 120 72C129 52 146 37 168 39C196 42 212 69 202 99C188 140 141 171 120 190Z"
              fill="none"
              stroke={`${phase.color}55`}
              strokeWidth="2"
              style={{ transition: 'stroke 0.5s ease' }}
            />
          </svg>

          {/* Center content */}
          <div className="relative z-10 -mt-1 text-center select-none">
            {running ? (
              <>
                <p
                  className="font-display text-2xl font-bold"
                  style={{ color: phase.color }}
                >
                  {phase.name}
                </p>
                <p className="text-4xl font-bold text-slate-700">
                  {phaseDuration - phaseState.elapsed}
                </p>
              </>
            ) : (
              <p className="font-display text-lg font-semibold text-slate-400">Ready</p>
            )}
          </div>
        </div>

      </div>

      {/* Controls */}
      <div className="flex items-center gap-4 justify-center">
        {!running ? (
          <button
            onClick={handleStart}
            className="px-8 py-3 bg-brand-600 text-white font-semibold rounded-full hover:bg-brand-700 shadow-md transition-all hover:shadow-lg"
          >
            ▶ Begin
          </button>
        ) : (
          <button
            onClick={handleStop}
            className="px-8 py-3 bg-slate-100 text-slate-700 font-semibold rounded-full hover:bg-slate-200 transition-all"
          >
            ◼ Stop
          </button>
        )}
      </div>

      {/* Session stats */}
      {(sessionSeconds > 0 || phaseState.cycles > 0) && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 flex gap-6 justify-center text-center">
          <div>
            <p className="text-2xl font-bold text-slate-800">{formatTime(sessionSeconds)}</p>
            <p className="text-xs text-slate-500 mt-1">Session time</p>
          </div>
          <div className="w-px bg-slate-100" />
          <div>
            <p className="text-2xl font-bold text-slate-800">{phaseState.cycles}</p>
            <p className="text-xs text-slate-500 mt-1">Cycles completed</p>
          </div>
        </div>
      )}

      {/* Phase legend */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <p className="text-sm font-semibold text-slate-700 mb-3">{technique.label} pattern</p>
        <div className="flex flex-wrap gap-3">
          {technique.phases.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full" style={{ background: p.color }} />
              <span className="text-sm text-slate-600">
                {p.name} <span className="font-medium text-slate-800">{p.duration}s</span>
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
