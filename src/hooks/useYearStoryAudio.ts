import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'yearStoryMusicMuted';
const TRACK_SRC = '/year-story.mp3';

export function useYearStoryAudio(active: boolean) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [muted, setMuted] = useState(() => localStorage.getItem(STORAGE_KEY) === '1');
  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = new Audio(TRACK_SRC);
    audio.id = 'year-story-audio';
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0.55;
    audio.setAttribute('playsinline', 'true');
    document.body.appendChild(audio);
    audioRef.current = audio;

    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onReady = () => setReady(true);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('canplaythrough', onReady);

    return () => {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio.remove();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('canplaythrough', onReady);
      audioRef.current = null;
    };
  }, []);

  const start = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || muted) return;
    try {
      await audio.play();
    } catch {
      setPlaying(false);
    }
  }, [muted]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = muted;
    localStorage.setItem(STORAGE_KEY, muted ? '1' : '0');
    if (!active || muted) {
      audio.pause();
      return;
    }
    void start();
  }, [active, muted, start]);

  useEffect(() => {
    if (!active) return;
    const unlock = () => {
      void start();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [active, start]);

  const toggleMuted = useCallback(() => {
    setMuted((current) => !current);
  }, []);

  return {
    muted,
    playing,
    ready,
    toggleMuted,
    start,
    stop,
  };
}
