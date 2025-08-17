import { useEffect, useRef, useState } from "react";
import useAudioVisualizer from "../hooks/useAudioVisualizer";
import { Play, Pause, Upload, Volume2 } from "lucide-react";

export default function Visualizer() {
  const canvasRef = useRef(null);
  const {
    audioRef,
    isPlaying,
    timeLabel,
    currentTime,
    duration,
    fileName,
    bars,
    setBars,
    loadFile,
    toggle,
    seek,
    readFrequencies,
    stopRead,
  } = useAudioVisualizer();

  const [volume, setVolume] = useState(1);

  // connect volume slider to <audio>
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume, audioRef]);

  // Draw loop using analyser data
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const resize = () => {
      const { width } = canvas.getBoundingClientRect();
      const height = Math.max(180, Math.floor(width * 0.25)); // responsive ratio
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.height = `${height}px`;
      canvas.style.width = `${width}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (freqs, len) => {
      // clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;

      // pick evenly spaced bins
      const step = Math.max(1, Math.floor(len / bars));
      const gap = 2;
      const barWidth = (w - gap * (bars - 1)) / bars;

      for (let i = 0, x = 0; i < bars; i++, x += barWidth + gap) {
        const idx = i * step;
        const v = freqs[idx] / 255; // 0..1
        const barHeight = v * h;

        // color by height (simple gradient)
        const hue = 200 + Math.floor(150 * v); // 200..350
        ctx.fillStyle = `hsl(${hue} 85% 60%)`;
        ctx.fillRect(x, h - barHeight, barWidth, barHeight);
      }
    };

    readFrequencies(draw);
    return () => {
      stopRead();
      ro.disconnect();
    };
  }, [bars, readFrequencies, stopRead]);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      }
      if (e.key === "ArrowRight") seek(currentTime + 5);
      if (e.key === "ArrowLeft") seek(currentTime - 5);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, seek, currentTime]);

  const onFile = (e) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
    e.target.value = ""; // allow selecting same file again
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl">
      {/* Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={toggle}
            className="inline-flex items-center gap-2 rounded-lg px-4 py-2 bg-indigo-600 hover:bg-indigo-500 active:scale-[.98] transition"
            aria-label={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4" />
            ) : (
              <Play className="w-4 h-4" />
            )}
            <span className="text-sm">{isPlaying ? "Pause" : "Play"}</span>
          </button>

          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Upload</span>
            <input
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={onFile}
            />
          </label>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-xs text-slate-400 truncate max-w-[240px]">
            {fileName || "No file loaded"}
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-slate-400" />
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-28"
              aria-label="Volume"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400">Bars</label>
            <input
              type="range"
              min="24"
              max="160"
              step="8"
              value={bars}
              onChange={(e) => setBars(Number(e.target.value))}
              className="w-28"
              aria-label="Number of bars"
            />
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="mt-4 rounded-xl overflow-hidden bg-slate-950">
        <canvas ref={canvasRef} className="w-full block" />
      </div>

      {/* Seek + time */}
      <div className="mt-4 flex items-center gap-3">
        <input
          type="range"
          min="0"
          max={duration || 0}
          step="0.01"
          value={duration ? currentTime : 0}
          onChange={(e) => seek(Number(e.target.value))}
          className="flex-1"
          aria-label="Seek"
        />
        <div className="text-xs text-slate-400 w-28 text-right tabular-nums">
          {timeLabel}
        </div>
      </div>

      {/* Hidden audio element */}
      <audio ref={audioRef} preload="metadata" />
    </div>
  );
}
