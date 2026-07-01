import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';

const AppContext = createContext(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};

const INITIAL_CAPTIONS = [
  { id: '1', start: 0, end: 3200, text: 'সবাইকে স্বাগতম আমাদের আজকের ভিডিওতে।' },
  { id: '2', start: 3200, end: 7000, text: 'আজকে আমরা দেখবো কিভাবে সহজে AI দিয়ে সাবটাইটেল তৈরি করা যায়।' },
  { id: '3', start: 7000, end: 11500, text: 'This is a premium AI caption editor built for South Asian creators.' },
];

const DEFAULT_STYLE = {
  fontFamily: 'Noto Sans Bengali',
  fontSize: 26,
  color: '#FCD34D',
  outlineType: 'soft',
  fontWeight: 700,
  backgroundType: 'none',
  verticalPosition: 85,
  horizontalPosition: 50,
  animationMode: 'word', // 'word' | 'block' | 'none'
  highlightColor: '#7c6bf5',
  slant: 0,
  rotation: 0,
  uppercase: false,
  bounceScale: 1.0,
  outlineSize: 2,
  outlineColor: '#000000',
  preset: 'none',
};

export function AppProvider({ children }) {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('sarvam_api_key') || '');
  const [captions, setCaptions] = useState(INITIAL_CAPTIONS);
  const [style, setStyle] = useState(DEFAULT_STYLE);
  const [videoFile, setVideoFile] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [currentTime, setCurrentTime] = useState(0); // ms
  const [duration, setDuration] = useState(0); // ms
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [transcribeProgress, setTranscribeProgress] = useState('');
  const [language, setLanguage] = useState('translit');
  const [isBehindSubjectEnabled, setIsBehindSubjectEnabled] = useState(false);
  const [isRotorLoading, setIsRotorLoading] = useState(false);
  const [peaks, setPeaks] = useState([]);
  const [isDecodingPeaks, setIsDecodingPeaks] = useState(false);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const videoRef = useRef(null);

  // Audio peaks extraction & caching
  useEffect(() => {
    if (!videoFile) {
      setPeaks([]);
      setIsDecodingPeaks(false);
      return;
    }

    let active = true;
    setIsDecodingPeaks(true);

    const extractPeaks = async () => {
      try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const arrayBuffer = await videoFile.arrayBuffer();
        if (!active) return;

        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
        if (!active) return;

        const channelData = audioBuffer.getChannelData(0);
        const length = channelData.length;
        const totalPoints = 8000;
        const chunkSize = Math.floor(length / totalPoints);
        const computedPeaks = [];
        let maxVal = 0;

        for (let i = 0; i < totalPoints; i++) {
          const start = i * chunkSize;
          const end = Math.min(start + chunkSize, length);
          let peak = 0;
          for (let j = start; j < end; j++) {
            const val = Math.abs(channelData[j]);
            if (val > peak) {
              peak = val;
            }
          }
          computedPeaks.push(peak);
          if (peak > maxVal) {
            maxVal = peak;
          }
        }

        const normalizedPeaks = maxVal > 0 
          ? computedPeaks.map(p => p / maxVal)
          : computedPeaks;

        if (active) {
          setPeaks(normalizedPeaks);
          setIsDecodingPeaks(false);
        }
      } catch (err) {
        console.error("Failed to decode audio peaks:", err);
        if (active) {
          setPeaks([]);
          setIsDecodingPeaks(false);
        }
      }
    };

    extractPeaks();

    return () => {
      active = false;
    };
  }, [videoFile]);

  // Save api key
  const saveApiKey = useCallback((key) => {
    setApiKey(key);
    if (key) localStorage.setItem('sarvam_api_key', key);
    else localStorage.removeItem('sarvam_api_key');
  }, []);

  // Caption mutations
  const updateCaption = useCallback((id, fields) => {
    setCaptions(prev => prev.map(c => c.id === id ? { ...c, ...fields } : c));
  }, []);

  const deleteCaption = useCallback((id) => {
    setCaptions(prev => prev.filter(c => c.id !== id));
  }, []);

  const addCaption = useCallback((afterId) => {
    setCaptions(prev => {
      const idx = afterId ? prev.findIndex(c => c.id === afterId) : prev.length - 1;
      const ref = prev[idx];
      const newStart = ref ? ref.end + 200 : 0;
      const newCap = { id: Date.now().toString(), start: newStart, end: newStart + 3000, text: 'নতুন সাবটাইটেল...' };
      const next = [...prev];
      next.splice(idx + 1, 0, newCap);
      return next;
    });
  }, []);

  const splitCaption = useCallback((id) => {
    setCaptions(prev => {
      const idx = prev.findIndex(c => c.id === id);
      if (idx === -1) return prev;
      const cap = prev[idx];
      const mid = Math.round((cap.start + cap.end) / 2);
      const words = cap.text.trim().split(' ');
      const half = Math.ceil(words.length / 2);
      const first = { ...cap, end: mid, text: words.slice(0, half).join(' ') };
      const second = { id: Date.now().toString(), start: mid, end: cap.end, text: words.slice(half).join(' ') };
      const next = [...prev];
      next.splice(idx, 1, first, second);
      return next;
    });
  }, []);

  const mergeCaption = useCallback((id) => {
    setCaptions(prev => {
      const idx = prev.findIndex(c => c.id === id);
      if (idx === -1 || idx >= prev.length - 1) return prev;
      const a = prev[idx];
      const b = prev[idx + 1];
      const merged = { ...a, end: b.end, text: a.text + ' ' + b.text };
      const next = [...prev];
      next.splice(idx, 2, merged);
      return next;
    });
  }, []);

  const reorderCaptions = useCallback(() => {
    setCaptions(prev => [...prev].sort((a, b) => a.start - b.start));
  }, []);

  // Video load
  const loadVideo = useCallback((file) => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoFile(file);
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setCurrentTime(0);
    setIsPlaying(false);
  }, [videoUrl]);

  const removeVideo = useCallback(() => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    setVideoFile(null);
    setVideoUrl(null);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setPeaks([]);
    setIsDecodingPeaks(false);
  }, [videoUrl]);

  // Playback control
  const seek = useCallback((ms) => {
    const limit = duration > 0 ? duration : Infinity;
    const clampedMs = Math.max(0, Math.min(ms, limit));
    setCurrentTime(clampedMs);
    if (videoRef.current) videoRef.current.currentTime = clampedMs / 1000;
  }, [duration]);

  const togglePlay = useCallback(() => {
    if (!videoRef.current) return;
    if (isPlaying) videoRef.current.pause();
    else videoRef.current.play();
    setIsPlaying(p => !p);
  }, [isPlaying]);

  // Active caption for overlay
  const activeCaption = captions.find(c => currentTime >= c.start && currentTime < c.end) || null;

  // SRT export
  const exportSRT = useCallback(() => {
    const content = generateSRT(captions);
    downloadText(content, 'captions.srt', 'text/plain');
  }, [captions]);

  // VTT export
  const exportVTT = useCallback(() => {
    const content = generateVTT(captions);
    downloadText(content, 'captions.vtt', 'text/vtt');
  }, [captions]);

  // JSON project export
  const exportJSON = useCallback(() => {
    const data = JSON.stringify({ captions, style, version: 1 }, null, 2);
    downloadText(data, 'project.json', 'application/json');
  }, [captions, style]);

  // SRT/VTT import
  const importSubtitles = useCallback((file) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      let parsed = [];
      if (file.name.endsWith('.srt')) parsed = parseSRT(text);
      else if (file.name.endsWith('.vtt')) parsed = parseVTT(text);
      else if (file.name.endsWith('.json')) {
        try {
          const data = JSON.parse(text);
          if (data.captions) { setCaptions(data.captions); if (data.style) setStyle(data.style); return; }
        } catch {}
      }
      if (parsed.length > 0) setCaptions(parsed);
    };
    reader.readAsText(file);
  }, []);

  // Sarvam AI transcription
  const transcribe = useCallback(async () => {
    if (!apiKey || !videoFile) return;
    setIsTranscribing(true);
    setTranscribeProgress('Extracting audio...');
    try {
      // Extract audio as webm blob via Web Audio API
      const audioCtx = new AudioContext();
      const arrayBuffer = await videoFile.arrayBuffer();
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
      const wavBlob = audioBufferToWavBlob(audioBuffer);

      setTranscribeProgress('Sending to Sarvam AI...');
      const formData = new FormData();
      formData.append('file', wavBlob, 'audio.wav');
      if (language === 'translit' || language === 'bn-IN-Latn') {
        formData.append('language_code', 'bn-IN');
        formData.append('mode', 'translit');
      } else {
        formData.append('language_code', language);
      }
      formData.append('model', 'saaras:v3');
      formData.append('with_timestamps', 'true');

      const res = await fetch('https://api.sarvam.ai/speech-to-text', {
        method: 'POST',
        headers: { 'api-subscription-key': apiKey },
        body: formData,
      });

      if (!res.ok) {
        const err = await res.text();
        throw new Error(`Sarvam AI error ${res.status}: ${err}`);
      }

      const data = await res.json();
      setTranscribeProgress('Processing results...');

      // Parse timestamped words into caption segments
      let newCaptions = [];
      if (data.timestamps && Array.isArray(data.timestamps.words) && data.timestamps.words.length > 0) {
        const words = data.timestamps.words;
        const startTimes = data.timestamps.start_time_seconds || [];
        const endTimes = data.timestamps.end_time_seconds || [];
        let chunk = [];
        let chunkWords = [];
        let segStart = null;
        words.forEach((word, idx) => {
          const wStart = Math.round((startTimes[idx] !== undefined ? startTimes[idx] : 0) * 1000);
          const wEnd = Math.round((endTimes[idx] !== undefined ? endTimes[idx] : (startTimes[idx] !== undefined ? startTimes[idx] + 1 : 1)) * 1000);
          if (segStart === null) segStart = wStart;
          chunk.push(word);
          chunkWords.push({ word, start: wStart, end: wEnd });
          const isLast = idx === words.length - 1;
          if (chunk.length >= 3 || isLast) {
            newCaptions.push({ 
              id: Date.now().toString() + idx, 
              start: segStart, 
              end: wEnd, 
              text: chunk.join(' ').trim(),
              words: chunkWords
            });
            chunk = [];
            chunkWords = [];
            segStart = null;
          }
        });
      } else if (data.chunks && data.chunks.length > 0) {
        // Group into ~3-word segments
        let chunk = [];
        let chunkWords = [];
        let segStart = null;
        data.chunks.forEach((word, idx) => {
          const wStart = Math.round((word.timestamp[0] || 0) * 1000);
          const wEnd = Math.round((word.timestamp[1] || word.timestamp[0] + 1) * 1000);
          if (segStart === null) segStart = wStart;
          chunk.push(word.text);
          chunkWords.push({ word: word.text, start: wStart, end: wEnd });
          const isLast = idx === data.chunks.length - 1;
          if (chunk.length >= 3 || isLast) {
            newCaptions.push({ 
              id: Date.now().toString() + idx, 
              start: segStart, 
              end: wEnd, 
              text: chunk.join(' ').trim(),
              words: chunkWords
            });
            chunk = [];
            chunkWords = [];
            segStart = null;
          }
        });
      } else if (data.transcript) {
        // Fallback: split single transcript block into 3-word chunks spaced evenly
        const words = data.transcript.trim().split(/\s+/).filter(Boolean);
        const wordsPerChunk = 3;
        const totalDuration = duration || 5000;
        const numChunks = Math.ceil(words.length / wordsPerChunk);
        const chunkDuration = totalDuration / numChunks;
        
        for (let i = 0; i < numChunks; i++) {
          const chunkWords = words.slice(i * wordsPerChunk, (i + 1) * wordsPerChunk);
          const start = i * chunkDuration;
          const end = start + chunkDuration;
          newCaptions.push({
            id: Date.now().toString() + '_' + i,
            start: Math.round(start),
            end: Math.round(end),
            text: chunkWords.join(' '),
          });
        }
      }

      if (newCaptions.length > 0) {
        setCaptions(newCaptions);
        setTranscribeProgress('Done!');
      } else {
        setTranscribeProgress('No speech detected.');
      }
    } catch (err) {
      setTranscribeProgress(`Error: ${err.message}`);
    } finally {
      setTimeout(() => setIsTranscribing(false), 2000);
    }
  }, [apiKey, videoFile, language, duration]);

  // Auto split segment helper
  const autoSplitSegment = useCallback((id, wordsPerChunk = 3) => {
    setCaptions(prev => {
      const idx = prev.findIndex(c => c.id === id);
      if (idx === -1) return prev;
      const cap = prev[idx];
      const words = cap.text.trim().split(/\s+/).filter(Boolean);
      if (words.length <= wordsPerChunk) return prev;

      const duration = cap.end - cap.start;
      const numChunks = Math.ceil(words.length / wordsPerChunk);
      const chunkDuration = duration / numChunks;
      const hasPrecise = cap.words && cap.words.length === words.length;

      const newSegments = [];
      for (let i = 0; i < numChunks; i++) {
        const chunkWords = words.slice(i * wordsPerChunk, (i + 1) * wordsPerChunk);
        const subWords = hasPrecise ? cap.words.slice(i * wordsPerChunk, (i + 1) * wordsPerChunk) : undefined;
        
        let start = cap.start + i * chunkDuration;
        let end = start + chunkDuration;
        if (subWords && subWords.length > 0) {
          start = subWords[0].start;
          end = subWords[subWords.length - 1].end;
        }

        newSegments.push({
          id: `${cap.id}_split_${i}_${Date.now()}`,
          start: Math.round(start),
          end: Math.round(end),
          text: chunkWords.join(' '),
          words: subWords,
        });
      }

      const next = [...prev];
      next.splice(idx, 1, ...newSegments);
      return next;
    });
  }, []);

  // Auto split all segments helper
  const autoSplitAllSegments = useCallback((wordsPerChunk = 3) => {
    setCaptions(prev => {
      let result = [];
      prev.forEach(cap => {
        const words = cap.text.trim().split(/\s+/).filter(Boolean);
        if (words.length <= wordsPerChunk) {
          result.push(cap);
          return;
        }

        const duration = cap.end - cap.start;
        const numChunks = Math.ceil(words.length / wordsPerChunk);
        const chunkDuration = duration / numChunks;
        const hasPrecise = cap.words && cap.words.length === words.length;

        for (let i = 0; i < numChunks; i++) {
          const chunkWords = words.slice(i * wordsPerChunk, (i + 1) * wordsPerChunk);
          const subWords = hasPrecise ? cap.words.slice(i * wordsPerChunk, (i + 1) * wordsPerChunk) : undefined;
          
          let start = cap.start + i * chunkDuration;
          let end = start + chunkDuration;
          if (subWords && subWords.length > 0) {
            start = subWords[0].start;
            end = subWords[subWords.length - 1].end;
          }

          result.push({
            id: `${cap.id}_split_${i}_${Date.now()}`,
            start: Math.round(start),
            end: Math.round(end),
            text: chunkWords.join(' '),
            words: subWords,
          });
        }
      });
      return result.sort((a, b) => a.start - b.start);
    });
  }, []);

  const value = {
    apiKey, saveApiKey,
    captions, setCaptions, updateCaption, deleteCaption, addCaption, splitCaption, mergeCaption, reorderCaptions,
    style, setStyle,
    videoFile, videoUrl, loadVideo, removeVideo,
    currentTime, setCurrentTime,
    duration, setDuration,
    isPlaying, setIsPlaying,
    togglePlay, seek,
    activeCaption,
    videoRef,
    exportSRT, exportVTT, exportJSON, importSubtitles,
    isTranscribing, transcribeProgress,
    transcribe,
    language, setLanguage,
    isBehindSubjectEnabled, setIsBehindSubjectEnabled,
    isRotorLoading, setIsRotorLoading,
    autoSplitSegment,
    autoSplitAllSegments,
    peaks,
    isDecodingPeaks,
    isExportingVideo, setIsExportingVideo,
    exportProgress, setExportProgress,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function downloadText(content, filename, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

function parseSRT(text) {
  const blocks = text.trim().split(/\n\s*\n/);
  return blocks.flatMap((block, i) => {
    const lines = block.trim().split('\n');
    if (lines.length < 3) return [];
    const timeLine = lines[1];
    const match = timeLine.match(/(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)/);
    if (!match) return [];
    const toMs = (h, m, s, ms) => (+h * 3600 + +m * 60 + +s) * 1000 + +ms;
    return [{
      id: Date.now().toString() + i,
      start: toMs(match[1], match[2], match[3], match[4]),
      end: toMs(match[5], match[6], match[7], match[8]),
      text: lines.slice(2).join('\n'),
    }];
  });
}

function parseVTT(text) {
  const toMs = (str) => {
    const parts = str.trim().split(/[:.,]/);
    if (parts.length === 3) {
      return (+parts[0] * 60 + +parts[1]) * 1000 + +parts[2];
    } else if (parts.length === 4) {
      return (+parts[0] * 3600 + +parts[1] * 60 + +parts[2]) * 1000 + +parts[3];
    }
    return 0;
  };
  const lines = text.split('\n');
  const captions = [];
  let i = 0;
  if (lines[0] && lines[0].trim().startsWith('WEBVTT')) i = 1;
  while (i < lines.length) {
    const timeLine = lines[i]?.match(/((?:\d+:)?\d+:\d+[.,]\d+)\s*-->\s*((?:\d+:)?\d+:\d+[.,]\d+)/);
    if (timeLine) {
      const textLines = [];
      i++;
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i]);
        i++;
      }
      captions.push({
        id: Date.now().toString() + captions.length,
        start: toMs(timeLine[1]),
        end: toMs(timeLine[2]),
        text: textLines.join('\n'),
      });
    } else {
      i++;
    }
  }
  return captions;
}

function audioBufferToWavBlob(buffer) {
  const numChannels = 1; // mono
  const sampleRate = buffer.sampleRate;
  const pcmData = buffer.getChannelData(0);
  const length = pcmData.length;
  const wavBuffer = new ArrayBuffer(44 + length * 2);
  const view = new DataView(wavBuffer);
  const write = (offset, str) => { for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i)); };
  write(0, 'RIFF');
  view.setUint32(4, 36 + length * 2, true);
  write(8, 'WAVE');
  write(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  write(36, 'data');
  view.setUint32(40, length * 2, true);
  let offset = 44;
  for (let i = 0; i < length; i++) {
    const s = Math.max(-1, Math.min(1, pcmData[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    offset += 2;
  }
  return new Blob([wavBuffer], { type: 'audio/wav' });
}

function formatSRTTime(ms) {
  const pad = (n, z = 2) => String(n).padStart(z, '0');
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const ms2 = ms % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms2, 3)}`;
}

function generateSRT(captions) {
  const sorted = [...captions].sort((a, b) => a.start - b.start);
  return sorted.map((c, i) =>
    `${i + 1}\n${formatSRTTime(c.start)} --> ${formatSRTTime(c.end)}\n${c.text}`
  ).join('\n\n');
}

function formatVTTTime(ms) {
  const pad = (n, z = 2) => String(n).padStart(z, '0');
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const ms2 = ms % 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms2, 3)}`;
}

function generateVTT(captions) {
  const sorted = [...captions].sort((a, b) => a.start - b.start);
  return 'WEBVTT\n\n' + sorted.map((c, i) =>
    `${i + 1}\n${formatVTTTime(c.start)} --> ${formatVTTTime(c.end)}\n${c.text}`
  ).join('\n\n');
}

export { parseSRT, parseVTT, formatSRTTime, formatVTTTime, generateSRT, generateVTT };
