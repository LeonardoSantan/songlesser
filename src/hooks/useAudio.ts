import { useEffect, useRef, useState } from 'react';

/** Player de áudio com corte no limite de segundos da etapa atual. */
export function useAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rafRef = useRef<number | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;
    return () => {
      audio.pause();
      if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function stop() {
    const audio = audioRef.current;
    if (audio) audio.pause();
    if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    setIsPlaying(false);
    setPosition(0);
  }

  /** Toca do início; sem `limitSeconds`, vai até o fim do preview. */
  function play(url: string, limitSeconds?: number) {
    const audio = audioRef.current;
    if (!audio) return;
    if (rafRef.current !== undefined) cancelAnimationFrame(rafRef.current);
    if (!audio.src || !audio.src.includes(url)) audio.src = url;
    audio.currentTime = 0;
    void audio.play().catch(() => setIsPlaying(false));
    setIsPlaying(true);
    setPosition(0);
    const tick = () => {
      setPosition(audio.currentTime);
      if (audio.ended || (limitSeconds !== undefined && audio.currentTime >= limitSeconds)) {
        stop();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  return { play, stop, isPlaying, position };
}
