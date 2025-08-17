import { useEffect, useMemo, useRef, useState } from "react";

export default function useAudioVisualizer() {
  const audioRef = useRef(null); // <audio> element
  const ctxRef = useRef(null); // AudioContext
  const analyserRef = useRef(null); // AnalyserNode
  const sourceRef = useRef(null); // MediaElementSource
  const rafRef = useRef(0); // requestAnimationFrame id
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [fileName, setFileName] = useState("");
  const [bars, setBars] = useState(96); // number of visual bars (responsive tweakable)

  // Derived time labels
  const timeLabel = useMemo(
    () => fmtTime(currentTime) + " / " + fmtTime(duration),
    [currentTime, duration]
  );

  // Load file into <audio>
  const loadFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    const url = URL.createObjectURL(file);
    const audio = audioRef.current;
    if (audio) {
      audio.src = url;
      audio.load();
    }
  };

  // Initialize Web Audio graph on first play (lazy)
  const ensureAudioGraph = async () => {
    if (ctxRef.current) return;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 2048; // ~1024 freq bins
    analyser.smoothingTimeConstant = 0.85;

    const audio = audioRef.current;
    const src = ctx.createMediaElementSource(audio);
    src.connect(analyser);
    analyser.connect(ctx.destination);

    ctxRef.current = ctx;
    analyserRef.current = analyser;
    sourceRef.current = src;
  };

  const play = async () => {
    await ensureAudioGraph();
    await ctxRef.current.resume();
    audioRef.current?.play();
  };

  const pause = () => {
    audioRef.current?.pause();
  };

  const toggle = async () => {
    if (isPlaying) pause();
    else await play();
  };

  const seek = (sec) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = Math.min(Math.max(sec, 0), duration || 0);
  };

  // Attach audio element events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onLoaded = () => setDuration(audio.duration || 0);
    const onTime = () => setCurrentTime(audio.currentTime || 0);
    const onEnd = () => setIsPlaying(false);

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnd);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnd);
    };
  }, []);

  // Pause audio when tab is hidden (nice touch)
  useEffect(() => {
    const onVis = () => {
      if (document.hidden && isPlaying) pause();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [isPlaying]);

  // Expose analyser frame reader
  const readFrequencies = (cb) => {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const bufferLength = analyser.frequencyBinCount; // half fftSize
    const dataArray = new Uint8Array(bufferLength);

    const frame = () => {
      analyser.getByteFrequencyData(dataArray);
      cb(dataArray, bufferLength);
      rafRef.current = requestAnimationFrame(frame);
    };
    rafRef.current = requestAnimationFrame(frame);
  };

  const stopRead = () => {
    cancelAnimationFrame(rafRef.current);
  };

  // Cleanup AudioContext on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      try {
        sourceRef.current?.disconnect();
        analyserRef.current?.disconnect();
        ctxRef.current?.close();
      } catch {}
    };
  }, []);

  return {
    // element refs
    audioRef,

    // state & metadata
    isPlaying,
    timeLabel,
    currentTime,
    duration,
    fileName,
    bars,
    setBars,

    // controls
    loadFile,
    toggle,
    play,
    pause,
    seek,

    // analyser helpers
    readFrequencies,
    stopRead,
  };
}

function fmtTime(sec = 0) {
  if (!isFinite(sec)) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
