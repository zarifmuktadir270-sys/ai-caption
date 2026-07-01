import React, { useState, useRef, useCallback } from 'react';
import { Plus, Trash2, Split, GitMerge, Clock, GripVertical, Check, Upload, Scissors, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const formatTime = (ms) => {
  const t = Math.max(0, ms) / 1000;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  const msRem = Math.round(ms % 1000);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(msRem).padStart(3, '0')}`;
};

function TimeInput({ value, onChange, label }) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState('');

  const startEdit = () => {
    setRaw(formatTime(value));
    setEditing(true);
  };

  const commit = () => {
    setEditing(false);
    // Parse mm:ss.ms or raw ms
    const match = raw.match(/^(\d+):(\d+)[.,](\d+)$/);
    if (match) {
      const ms = (+match[1] * 60 + +match[2]) * 1000 + +match[3];
      onChange(ms);
    } else {
      const num = parseInt(raw);
      if (!isNaN(num)) onChange(num);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] text-textCustom3 font-bold uppercase tracking-wider">{label}</span>
      {editing ? (
        <input
          autoFocus
          value={raw}
          onChange={e => setRaw(e.target.value)}
          onBlur={commit}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') setEditing(false); }}
          className="w-full bg-bg3 border border-accent text-textCustom text-[11px] px-2 py-1.5 rounded font-mono outline-none"
        />
      ) : (
        <button
          onClick={startEdit}
          className="w-full text-left bg-bg3 border border-borderCustom2 hover:border-accent/50 text-textCustom text-[11px] px-2 py-1.5 rounded font-mono transition-colors"
        >
          {formatTime(value)}
        </button>
      )}
    </div>
  );
}

export default function SubtitleList() {
  const {
    captions, setCaptions, updateCaption, deleteCaption, addCaption,
    splitCaption, mergeCaption, reorderCaptions,
    currentTime, seek,
    importSubtitles,
    autoSplitSegment,
    autoSplitAllSegments,
  } = useApp();

  const [selectedId, setSelectedId] = useState(null);
  const dragItem = useRef(null);
  const dragOverItem = useRef(null);
  const fileRef = useRef(null);

  const handleDragStart = (id) => { dragItem.current = id; };
  const handleDragEnter = (id) => { dragOverItem.current = id; };
  const handleDragEnd = () => {
    if (!dragItem.current || !dragOverItem.current || dragItem.current === dragOverItem.current) return;
    const from = sorted.findIndex(c => c.id === dragItem.current);
    const to = sorted.findIndex(c => c.id === dragOverItem.current);
    if (from === -1 || to === -1 || from === to) return;

    const newSorted = [...sorted];
    const [moved] = newSorted.splice(from, 1);
    const duration = moved.end - moved.start;

    if (to === 0) {
      const nextCap = newSorted[0];
      const newStart = Math.max(0, nextCap.start - duration - 200);
      moved.start = newStart;
      moved.end = Math.max(newStart + 10, nextCap.start - 10);
    } else if (to === sorted.length - 1) {
      const prevCap = newSorted[newSorted.length - 1];
      moved.start = prevCap.end + 200;
      moved.end = moved.start + duration;
    } else {
      const prevCap = newSorted[to - 1];
      const nextCap = newSorted[to];
      const space = nextCap.start - prevCap.end;
      if (space > duration + 200) {
        moved.start = prevCap.end + 100;
        moved.end = moved.start + duration;
      } else if (space > 20) {
        moved.start = prevCap.end + 10;
        moved.end = nextCap.start - 10;
      } else {
        moved.start = prevCap.end + 2;
        moved.end = nextCap.start - 2;
      }
    }

    newSorted.splice(to, 0, moved);
    setCaptions(newSorted);

    dragItem.current = null;
    dragOverItem.current = null;
  };

  const sorted = [...captions].sort((a, b) => a.start - b.start);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 flex-shrink-0">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-textCustom">Subtitle Segments</h3>
          <span className="text-[10px] bg-bg3 border border-borderCustom2 text-textCustom2 px-2 py-0.5 rounded-full font-mono">
            {captions.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            title="Import SRT/VTT/JSON"
            className="p-1.5 bg-bg3 hover:bg-bg4 border border-borderCustom2 text-textCustom2 hover:text-accent rounded-radius2 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <input ref={fileRef} type="file" accept=".srt,.vtt,.json" onChange={e => { importSubtitles(e.target.files[0]); e.target.value = ''; }} className="hidden" />
          <button
            onClick={() => addCaption(null)}
            className="px-3 py-1.5 bg-accent hover:bg-accent2 text-white text-xs font-semibold rounded-radius2 flex items-center gap-1 transition-all shadow-sm shadow-accent/20"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      </div>

      {/* Auto-Split Global Actions */}
      {captions.length > 0 && (
        <div className="flex items-center justify-between mb-3 px-3 py-2 bg-bg2 border border-borderCustom rounded-[12px] flex-shrink-0 text-xs gap-2">
          <span className="text-textCustom2 text-[10px] font-semibold uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-accent" /> Auto-Split All Chunks:
          </span>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => autoSplitAllSegments(1)}
              className="px-2 py-1 bg-bg3 border border-borderCustom2 text-textCustom2 hover:text-accent hover:border-accent text-[9px] font-bold rounded uppercase transition-colors"
              title="Split all captions into individual words"
            >
              1 Word
            </button>
            <button
              onClick={() => autoSplitAllSegments(2)}
              className="px-2 py-1 bg-bg3 border border-borderCustom2 text-textCustom2 hover:text-accent hover:border-accent text-[9px] font-bold rounded uppercase transition-colors"
              title="Split all captions into 2-word groups"
            >
              2 Words
            </button>
            <button
              onClick={() => autoSplitAllSegments(3)}
              className="px-2 py-1 bg-bg3 border border-borderCustom2 text-textCustom2 hover:text-accent hover:border-accent text-[9px] font-bold rounded uppercase transition-colors"
              title="Split all captions into 3-word groups"
            >
              3 Words
            </button>
          </div>
        </div>
      )}

      {/* List */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-2">
        {sorted.map((cap, index) => {
          const isActive = currentTime >= cap.start && currentTime < cap.end;
          const isSelected = selectedId === cap.id;
          return (
            <div
              key={cap.id}
              draggable
              onDragStart={() => handleDragStart(cap.id)}
              onDragEnter={() => handleDragEnter(cap.id)}
              onDragEnd={handleDragEnd}
              onClick={() => setSelectedId(isSelected ? null : cap.id)}
              className={`p-3 rounded-radius border transition-all cursor-pointer select-none ${
                isActive
                  ? 'bg-accent/10 border-accent/50 shadow-sm shadow-accent/10'
                  : isSelected
                  ? 'bg-bg3 border-borderCustom2'
                  : 'bg-bg2 border-borderCustom hover:bg-bg3 hover:border-borderCustom2'
              }`}
            >
              {/* Top row */}
              <div className="flex items-center gap-2 mb-2">
                <GripVertical className="w-3.5 h-3.5 text-textCustom3 flex-shrink-0" style={{ cursor: 'grab' }} />
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded font-mono ${isActive ? 'bg-accent/20 text-accent' : 'bg-bg4 text-textCustom3'}`}>
                  #{index + 1}
                </span>
                <div className="flex items-center gap-1 text-[11px] font-mono text-textCustom2 flex-1">
                  <Clock className="w-3 h-3 text-textCustom3" />
                  <span>{formatTime(cap.start)}</span>
                  <span className="text-textCustom3">→</span>
                  <span>{formatTime(cap.end)}</span>
                </div>
                {isActive && (
                  <span className="text-[9px] font-bold text-accent tracking-widest animate-pulse">LIVE</span>
                )}
                <div className="flex items-center gap-0.5" onClick={e => e.stopPropagation()}>
                  <button onClick={() => seek(cap.start)} title="Jump here" className="p-1 hover:bg-bg4 rounded text-textCustom2 hover:text-accent transition-colors">
                    <Clock className="w-3 h-3" />
                  </button>
                  <button onClick={() => autoSplitSegment(cap.id, 2)} title="Auto-Split (2 Words)" className="p-1 hover:bg-bg4 rounded text-textCustom2 hover:text-accent transition-colors">
                    <Scissors className="w-3 h-3" />
                  </button>
                  <button onClick={() => splitCaption(cap.id)} title="Split at midpoint" className="p-1 hover:bg-bg4 rounded text-textCustom2 hover:text-accent transition-colors">
                    <Split className="w-3 h-3" />
                  </button>
                  {index < captions.length - 1 && (
                    <button onClick={() => mergeCaption(cap.id)} title="Merge with next" className="p-1 hover:bg-bg4 rounded text-textCustom2 hover:text-accent transition-colors">
                      <GitMerge className="w-3 h-3" />
                    </button>
                  )}
                  <button onClick={() => deleteCaption(cap.id)} title="Delete" className="p-1 hover:bg-bg4 rounded text-textCustom2 hover:text-red-400 transition-colors">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Text */}
              <textarea
                value={cap.text}
                onChange={e => updateCaption(cap.id, { text: e.target.value })}
                onClick={e => e.stopPropagation()}
                rows={2}
                className={`w-full bg-bg3 border text-textCustom text-xs p-2 rounded-radius2 resize-none outline-none transition-colors font-sans leading-relaxed ${
                  isActive ? 'border-accent/40 focus:border-accent' : 'border-borderCustom2 focus:border-accent'
                }`}
                placeholder="Type subtitle text here..."
                style={{ fontFamily: 'inherit' }}
              />

              {/* Timestamps — shown when selected */}
              {isSelected && (
                <div className="grid grid-cols-2 gap-2 mt-2" onClick={e => e.stopPropagation()}>
                  <TimeInput label="Start" value={cap.start} onChange={v => updateCaption(cap.id, { start: v })} />
                  <TimeInput label="End" value={cap.end} onChange={v => updateCaption(cap.id, { end: v })} />
                </div>
              )}
            </div>
          );
        })}

        {captions.length === 0 && (
          <div className="text-center py-12 text-textCustom3 text-xs">
            <p className="mb-2">No subtitle segments yet.</p>
            <p>Upload a video and auto-transcribe, or click <strong>Add</strong> to create one.</p>
          </div>
        )}
      </div>
    </div>
  );
}
