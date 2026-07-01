import React, { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import { useApp } from '../context/AppContext.jsx';

const TRACK_HEIGHT = 48;
const HEADER_W = 64;
const MIN_DURATION_MS = 200;

// 1. Memoized Waveform Canvas Component
const WaveformCanvas = React.memo(function WaveformCanvas({ peaks, width, height, dpr }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Multiply canvas width and height by dpr and scale context to prevent blurriness
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);
    if (!peaks || peaks.length === 0) return;

    ctx.fillStyle = 'rgba(124, 107, 245, 0.08)';
    ctx.strokeStyle = 'rgba(124, 107, 245, 0.35)';
    ctx.lineWidth = 1.5;

    const numPeaks = peaks.length;
    const barWidth = width / numPeaks;
    const midY = height / 2;

    ctx.beginPath();
    for (let i = 0; i < numPeaks; i++) {
      const x = i * barWidth;
      const val = peaks[i] || 0;
      const amplitude = val * (height * 0.45);
      ctx.moveTo(x, midY - amplitude);
      ctx.lineTo(x, midY + amplitude);
    }
    ctx.stroke();
  }, [peaks, width, height, dpr]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute pointer-events-none"
      style={{
        left: `${HEADER_W}px`,
        top: '32px',
        width: `${width}px`,
        height: `${height}px`,
        zIndex: 0,
      }}
    />
  );
});

// 2. Memoized Timeline Ruler Component
const TimelineRuler = React.memo(function TimelineRuler({ 
  totalDurationMs, 
  markerInterval, 
  numMarkers, 
  msToX, 
  formatMs, 
  onMouseDown 
}) {
  return (
    <div 
      onMouseDown={onMouseDown}
      className="absolute top-0 left-0 right-0 h-8 border-b border-borderCustom bg-bg2/80 z-10" 
      style={{ paddingLeft: `${HEADER_W}px`, cursor: 'ew-resize' }}
    >
      {Array.from({ length: numMarkers + 1 }).map((_, i) => {
        const ms = i * markerInterval;
        const x = msToX(ms);
        return (
          <div key={i} className="absolute top-0 flex flex-col items-center" style={{ left: `${HEADER_W + x}px` }}>
            <div className="w-px h-2 bg-borderCustom2 mt-1" />
            <span className="text-[9px] font-mono text-textCustom3 mt-0.5">{formatMs(ms)}</span>
          </div>
        );
      })}
    </div>
  );
});

// 3. Memoized Timeline Tracks Component
const TimelineTracks = React.memo(function TimelineTracks({
  sortedCaptions,
  msToX,
  startDrag,
  trackHeight,
  isMounted
}) {
  return (
    <>
      {sortedCaptions.map((cap, idx) => {
        const x = msToX(cap.start);
        const w = Math.max(msToX(cap.end - cap.start), 20);
        return (
          <div
            key={cap.id}
            className="absolute flex items-center"
            style={{ top: `${32 + idx * trackHeight}px`, height: `${trackHeight}px`, left: 0, right: 0 }}
          >
            {/* Row label */}
            <div className="flex-shrink-0 flex items-center justify-center bg-bg2 border-r border-borderCustom text-[10px] text-textCustom3 font-mono"
              style={{ width: `${HEADER_W}px`, height: '100%' }}>
              #{idx + 1}
            </div>

            {/* Block */}
            <div
              className="absolute flex items-center group"
              style={{ left: `${HEADER_W + x}px`, width: `${w}px`, top: 4, bottom: 4 }}
            >
              {/* Left resize handle */}
              <div
                onMouseDown={e => startDrag(e, cap.id, 'left')}
                className={`absolute left-0 top-0 bottom-0 w-2 z-10 bg-accent/30 hover:bg-accent/60 rounded-l transition-colors ${isMounted ? 'cursor-ew-resize' : ''}`}
              />
              {/* Block body */}
              <div
                onMouseDown={e => startDrag(e, cap.id, 'move')}
                className={`absolute inset-0 inset-x-2 bg-accent/20 border border-accent/40 rounded flex items-center px-2 overflow-hidden hover:bg-accent/30 transition-colors ${isMounted ? 'cursor-grab active:cursor-grabbing' : ''}`}
                title={cap.text}
              >
                <span className="text-[10px] text-accent font-medium truncate leading-none">{cap.text}</span>
              </div>
              {/* Right resize handle */}
              <div
                onMouseDown={e => startDrag(e, cap.id, 'right')}
                className={`absolute right-0 top-0 bottom-0 w-2 z-10 bg-accent/30 hover:bg-accent/60 rounded-r transition-colors ${isMounted ? 'cursor-ew-resize' : ''}`}
              />
            </div>
          </div>
        );
      })}
    </>
  );
});

// 4. Memoized Playhead Component
const Playhead = React.memo(function Playhead({ currentTime, msToX }) {
  return (
    <div
      className="absolute top-0 bottom-0 w-px bg-accent z-20 pointer-events-none"
      style={{ left: `${HEADER_W + msToX(currentTime)}px` }}
    >
      <div className="w-2.5 h-2.5 bg-accent rounded-full -ml-1 mt-1" />
    </div>
  );
});

// Main Timeline Component
export default function Timeline() {
  const { captions, updateCaption, currentTime, duration, seek, peaks, isPlaying } = useApp();
  const containerRef = useRef(null);
  const [zoom, setZoom] = useState(1); // px per second
  const [isDragging, setIsDragging] = useState(false);
  const [containerW, setContainerW] = useState(800);
  const [isMounted, setIsMounted] = useState(false);

  const totalDurationMs = Math.max(duration, captions.reduce((m, c) => Math.max(m, c.end), 0), 30000);
  const pxPerMs = zoom * containerW / totalDurationMs;

  useEffect(() => {
    setIsMounted(true);
    if (!containerRef.current) return;
    const obs = new ResizeObserver(([e]) => setContainerW(e.contentRect.width));
    obs.observe(containerRef.current);
    try {
      containerRef.current.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } catch (e) {}
    return () => obs.disconnect();
  }, []);

  const msToX = useCallback((ms) => ms * pxPerMs, [pxPerMs]);
  const xToMs = useCallback((x) => x / pxPerMs, [pxPerMs]);

  const sorted = useMemo(() => {
    return [...captions].sort((a, b) => a.start - b.start);
  }, [captions]);

  const startDrag = useCallback((e, id, type) => {
    e.preventDefault();
    e.stopPropagation();
    const cap = captions.find(c => c.id === id);
    if (!cap) return;

    setIsDragging(true);
    const startX = e.clientX;
    const origStart = cap.start;
    const origEnd = cap.end;

    const handleMouseMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      const dMs = xToMs(dx);
      if (type === 'move') {
        const newStart = Math.max(0, origStart + dMs);
        const newEnd = newStart + (origEnd - origStart);
        updateCaption(id, { start: Math.round(newStart), end: Math.round(newEnd) });
      } else if (type === 'left') {
        const newStart = Math.max(0, Math.min(origEnd - MIN_DURATION_MS, origStart + dMs));
        updateCaption(id, { start: Math.round(newStart) });
      } else if (type === 'right') {
        const newEnd = Math.max(origStart + MIN_DURATION_MS, origEnd + dMs);
        updateCaption(id, { end: Math.round(newEnd) });
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [captions, updateCaption, xToMs]);

  const handleTrackClick = useCallback((e) => {
    if (isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - HEADER_W;
    if (x < 0) return;
    seek(Math.round(xToMs(x)));
  }, [isDragging, seek, xToMs]);

  // Window-level drag scrubbing on the time ruler
  const handleRulerMouseDown = useCallback((e) => {
    e.preventDefault();
    
    const handleDrag = (moveEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const x = moveEvent.clientX - rect.left - HEADER_W + containerRef.current.scrollLeft;
      const newMs = xToMs(Math.max(0, x));
      seek(newMs);
    };

    const handleWindowMouseUp = () => {
      window.removeEventListener('mousemove', handleDrag);
      window.removeEventListener('mouseup', handleWindowMouseUp);
    };

    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left - HEADER_W + containerRef.current.scrollLeft;
      seek(xToMs(Math.max(0, x)));
    }

    window.addEventListener('mousemove', handleDrag);
    window.addEventListener('mouseup', handleWindowMouseUp);
  }, [seek, xToMs]);

  // Automatic scrolling/centering of the timeline during playback
  useEffect(() => {
    if (!containerRef.current || !isPlaying) return;
    const container = containerRef.current;
    const playheadX = msToX(currentTime);
    const scrollLeft = playheadX - (container.clientWidth - HEADER_W) / 2;
    container.scrollLeft = Math.max(0, scrollLeft);
  }, [currentTime, isPlaying, msToX]);

  // Time markers
  const markerInterval = totalDurationMs > 60000 ? 10000 : totalDurationMs > 20000 ? 5000 : 2000;
  const numMarkers = Math.ceil(totalDurationMs / markerInterval);

  const formatMs = (ms) => {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  return (
    <div
      className="bg-bg1 border border-borderCustom rounded-[12px] overflow-hidden select-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-borderCustom bg-bg2">
        <span className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider">Timeline</span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-textCustom3">Zoom</span>
          <input
            type="range" min="0.5" max="5" step="0.25" value={zoom}
            onChange={e => setZoom(parseFloat(e.target.value))}
            className="w-20 h-1.5 accent-accent cursor-pointer"
          />
          <span className="text-[10px] text-accent font-mono w-8">{zoom}x</span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="overflow-x-auto overflow-y-hidden cursor-crosshair"
        style={{ height: `${TRACK_HEIGHT * Math.max(sorted.length, 1) + 32}px` }}
        onClick={handleTrackClick}
      >
        <div style={{ width: `${HEADER_W + msToX(totalDurationMs)}px`, position: 'relative', height: '100%' }}>
          
          {/* Waveform Canvas */}
          <WaveformCanvas 
            peaks={peaks}
            width={msToX(totalDurationMs)}
            height={TRACK_HEIGHT * Math.max(sorted.length, 1)}
            dpr={window.devicePixelRatio || 1}
          />

          {/* Time ruler */}
          <TimelineRuler 
            totalDurationMs={totalDurationMs}
            markerInterval={markerInterval}
            numMarkers={numMarkers}
            msToX={msToX}
            formatMs={formatMs}
            onMouseDown={handleRulerMouseDown}
          />

          {/* Playhead */}
          <Playhead currentTime={currentTime} msToX={msToX} />

          {/* Subtitle tracks */}
          <TimelineTracks 
            sortedCaptions={sorted}
            msToX={msToX}
            startDrag={startDrag}
            trackHeight={TRACK_HEIGHT}
            isMounted={isMounted}
          />
        </div>
      </div>
    </div>
  );
}
