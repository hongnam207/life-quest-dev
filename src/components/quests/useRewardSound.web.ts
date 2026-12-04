import { useEffect, useRef } from 'react';

import type { QuestRewardNotice } from '@/domain/services/rewardNotice';

const melodies = {
  completion: [523.25, 659.25, 783.99],
  milestone: [587.33, 739.99, 880, 1174.66],
  level: [523.25, 659.25, 783.99, 1046.5, 1318.51],
};

export function useRewardSound(notice: QuestRewardNotice | null) {
  const audio = useRef<AudioContext | null>(null);
  const lastPlayed = useRef<QuestRewardNotice | null>(null);

  useEffect(() => {
    // A quest save resolves asynchronously. Unlock audio during the input gesture.
    const unlock = () => {
      if (typeof window.AudioContext !== 'function') return;
      try {
        const context = audio.current ?? new window.AudioContext();
        audio.current = context;
        if (context.state !== 'running') void context.resume().catch(() => undefined);
      } catch {
        // Audio is optional when the browser or output device blocks it.
      }
    };
    const gestures = ['pointerup', 'keydown'] as const;
    for (const gesture of gestures) window.addEventListener(gesture, unlock, true);
    return () => {
      for (const gesture of gestures) window.removeEventListener(gesture, unlock, true);
      const context = audio.current;
      audio.current = null;
      if (context) void context.close().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (!notice || lastPlayed.current === notice) return;
    lastPlayed.current = notice;
    const context = audio.current;
    if (context?.state !== 'running' || document.visibilityState !== 'visible') return;

    const melody = notice.levelsGained > 0 ? melodies.level
      : notice.milestones.length > 0 ? melodies.milestone : melodies.completion;
    const start = context.currentTime;
    melody.forEach((frequency, index) => {
      const note = context.createOscillator();
      const gain = context.createGain();
      const beginsAt = start + index * 0.085;
      const endsAt = beginsAt + 0.28;
      note.type = 'sine';
      note.frequency.value = frequency;
      gain.gain.setValueAtTime(0, beginsAt);
      gain.gain.linearRampToValueAtTime(0.065, beginsAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, endsAt);
      note.connect(gain);
      gain.connect(context.destination);
      note.onended = () => {
        note.disconnect();
        gain.disconnect();
      };
      note.start(beginsAt);
      note.stop(endsAt);
    });
  }, [notice]);
}
