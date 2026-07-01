import React from 'react';
import { FileText, Download, Code, Save, Upload, FolderOpen, Film, Loader2, X } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function ExportPanel() {
  const {
    exportSRT,
    exportVTT,
    exportJSON,
    importSubtitles,
    captions,
    style,
    videoRef,
    videoUrl,
    isExportingVideo,
    setIsExportingVideo,
    exportProgress,
    setExportProgress,
  } = useApp();

  const exportCancelledRef = React.useRef(false);

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (file) importSubtitles(file);
    e.target.value = '';
  };

  const cancelVideoExport = () => {
    exportCancelledRef.current = true;
    setIsExportingVideo(false);
    setExportProgress(0);
    if (videoRef.current) {
      videoRef.current.pause();
    }
  };

  const handleExportVideo = async () => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;

    // Pause video playback
    video.pause();

    exportCancelledRef.current = false;
    setIsExportingVideo(true);
    setExportProgress(0);

    // Create high-res render canvas matching intrinsic video dimensions
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');

    // Save initial playback states
    const originalMuted = video.muted;
    const originalTime = video.currentTime;
    video.muted = true;

    // Capture the audio track from the media element
    let audioTrack = null;
    try {
      const stream = video.captureStream ? video.captureStream() : (video.mozCaptureStream ? video.mozCaptureStream() : null);
      if (stream) {
        audioTrack = stream.getAudioTracks()[0];
      }
    } catch (e) {
      console.warn("Could not capture video audio stream for export:", e);
    }

    // Capture canvas stream at 30 FPS
    const canvasStream = canvas.captureStream(30);
    const outputTracks = [...canvasStream.getVideoTracks()];
    if (audioTrack) {
      outputTracks.push(audioTrack);
    }
    const outputStream = new MediaStream(outputTracks);

    let mediaRecorder;
    const chunks = [];
    const mimeTypes = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4'
    ];
    let selectedMime = '';
    for (const mime of mimeTypes) {
      if (MediaRecorder.isTypeSupported(mime)) {
        selectedMime = mime;
        break;
      }
    }

    try {
      mediaRecorder = new MediaRecorder(outputStream, { mimeType: selectedMime });
    } catch (e) {
      mediaRecorder = new MediaRecorder(outputStream);
    }

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
      video.muted = originalMuted;
      video.currentTime = originalTime;

      if (exportCancelledRef.current) {
        return;
      }

      const blob = new Blob(chunks, { type: selectedMime || 'video/webm' });
      const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';
      
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `captioned_video.${ext}`;
      a.click();
      URL.revokeObjectURL(a.href);

      setIsExportingVideo(false);
      setExportProgress(0);
    };

    video.currentTime = 0;

    const startRecording = () => {
      mediaRecorder.start();
      video.play().catch(err => {
        console.error("Video playback failed during export:", err);
        mediaRecorder.stop();
      });

      let animFrameId;
      const render = () => {
        if (exportCancelledRef.current) {
          cancelAnimationFrame(animFrameId);
          mediaRecorder.stop();
          return;
        }

        if (video.ended || video.paused) {
          cancelAnimationFrame(animFrameId);
          mediaRecorder.stop();
          return;
        }

        // Draw current video frame to canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Find active subtitle block for overlay rendering
        const curTimeMs = video.currentTime * 1000;
        const activeCap = captions.find(c => curTimeMs >= c.start && curTimeMs < c.end);
        if (activeCap) {
          drawSubtitlesOnCanvas(ctx, canvas.width, canvas.height, activeCap, curTimeMs, style);
        }

        // Progress percentage
        const prog = Math.min(99, Math.round((video.currentTime / video.duration) * 100));
        setExportProgress(prog);

        animFrameId = requestAnimationFrame(render);
      };

      animFrameId = requestAnimationFrame(render);
    };

    const onSeeked = () => {
      video.removeEventListener('seeked', onSeeked);
      startRecording();
    };

    if (video.readyState >= 2) {
      video.addEventListener('seeked', onSeeked);
    } else {
      setTimeout(startRecording, 500);
    }
  };

  const actions = [
    {
      label: 'Export SRT',
      sub: 'SubRip Subtitle',
      icon: FileText,
      onClick: exportSRT,
      disabled: captions.length === 0,
      borderHoverClass: 'hover:border-accent/40',
      textHoverClass: 'group-hover:text-accent',
    },
    {
      label: 'Export VTT',
      sub: 'WebVTT Format',
      icon: Code,
      onClick: exportVTT,
      disabled: captions.length === 0,
      borderHoverClass: 'hover:border-accent/40',
      textHoverClass: 'group-hover:text-accent',
    },
    {
      label: 'Save Project',
      sub: 'JSON with styles',
      icon: Save,
      onClick: exportJSON,
      disabled: captions.length === 0,
      borderHoverClass: 'hover:border-greenCustom/40',
      textHoverClass: 'group-hover:text-greenCustom',
    },
    {
      label: 'Export Video',
      sub: 'Burned captions',
      icon: Film,
      onClick: handleExportVideo,
      disabled: captions.length === 0 || !videoUrl,
      borderHoverClass: 'hover:border-purple-500/40',
      textHoverClass: 'group-hover:text-purple-400',
    },
  ];

  return (
    <div className="bg-bg1 border border-borderCustom rounded-[12px] p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-textCustom">Export & Import</h3>
          <p className="text-[11px] text-textCustom2 mt-0.5">{captions.length} segment{captions.length !== 1 ? 's' : ''} ready</p>
        </div>
        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-bg3 hover:bg-bg4 border border-borderCustom2 hover:border-accent/40 text-textCustom2 hover:text-accent text-xs font-semibold rounded-radius2 cursor-pointer transition-all">
          <FolderOpen className="w-3.5 h-3.5" />
          Import
          <input type="file" accept=".srt,.vtt,.json" onChange={handleImport} className="hidden" />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {actions.map(({ label, sub, icon: Icon, onClick, disabled, borderHoverClass, textHoverClass }) => (
          <button
            key={label}
            onClick={onClick}
            disabled={disabled}
            className={`p-3 bg-bg2 hover:bg-bg3 border border-borderCustom2 ${borderHoverClass} rounded-[12px] flex flex-col items-center justify-center gap-1.5 group transition-all disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <Icon className={`w-5 h-5 text-textCustom2 ${textHoverClass} transition-colors`} />
            <span className="text-xs font-semibold text-textCustom">{label}</span>
            <span className="text-[10px] text-textCustom3">{sub}</span>
            <Download className={`w-3 h-3 text-textCustom3 ${textHoverClass} mt-0.5 transition-colors`} />
          </button>
        ))}
      </div>

      {/* Render Progress Modal Overlay */}
      {isExportingVideo && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-bg2 border border-borderCustom rounded-[16px] p-6 max-w-md w-full flex flex-col items-center text-center gap-4 shadow-2xl">
            <div className="relative flex items-center justify-center">
              <Loader2 className="w-16 h-16 text-purple-500 animate-spin" />
              <Film className="w-6 h-6 text-white absolute" />
            </div>
            
            <div className="flex flex-col gap-1">
              <h4 className="text-sm font-bold text-textCustom">Exporting Subtitled Video</h4>
              <p className="text-xs text-textCustom2">Burning styles and captions into the video...</p>
            </div>
            
            <div className="w-full bg-bg3 border border-borderCustom2 h-2.5 rounded-full overflow-hidden relative">
              <div 
                className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 transition-all duration-300"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
            
            <span className="text-xs font-mono font-bold text-purple-400">{exportProgress}%</span>
            
            <p className="text-[11px] text-textCustom3 max-w-xs leading-relaxed">
              ⚠️ Please keep this tab active and visible. The render loop will pause if you switch tabs.
            </p>
            
            <button
              onClick={cancelVideoExport}
              className="mt-2 flex items-center gap-1.5 px-4 py-2 bg-red-500/10 hover:bg-red-500/25 border border-red-500/30 text-red-400 text-xs font-semibold rounded-radius2 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Cancel Export
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── High-Fidelity Canvas text rendering helpers ─────────────────────────────

function drawSubtitlesOnCanvas(ctx, canvasWidth, canvasHeight, caption, timeMs, style) {
  const designWidth = 640;
  const scale = canvasWidth / designWidth;

  const fontSize = style.fontSize * scale;
  ctx.font = `${style.fontWeight} ${fontSize}px '${style.fontFamily}', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const text = style.uppercase ? caption.text.toUpperCase() : caption.text;

  const x = ((style.horizontalPosition ?? 50) / 100) * canvasWidth;
  const y = (style.verticalPosition / 100) * canvasHeight;

  ctx.save();
  ctx.translate(x, y);

  if (style.rotation) {
    ctx.rotate((style.rotation * Math.PI) / 180);
  }
  if (style.slant) {
    ctx.transform(1, 0, Math.tan((style.slant * Math.PI) / 180), 1, 0, 0);
  }

  const backgrounds = {
    none: 'transparent',
    dark: 'rgba(0,0,0,0.55)',
    black: 'rgba(0,0,0,0.9)',
    yellow: 'rgba(250,200,0,0.9)',
  };

  const hasBackground = style.backgroundType !== 'none';

  const words = caption.text.split(' ');
  const hasPreciseTimestamps = caption.words && caption.words.length === words.length;
  const isWordAnimation = style.animationMode === 'word';

  if (isWordAnimation) {
    const measuredWords = words.map((word, i) => {
      const displayWord = style.uppercase ? word.toUpperCase() : word;
      const metrics = ctx.measureText(displayWord);
      return {
        word: displayWord,
        width: metrics.width,
        origWord: word,
        index: i,
      };
    });

    const spaceMetrics = ctx.measureText(' ');
    const spaceWidth = spaceMetrics.width;
    const totalWidth = measuredWords.reduce((sum, w) => sum + w.width, 0) + (words.length - 1) * spaceWidth;

    let startX = -totalWidth / 2;

    if (hasBackground) {
      ctx.fillStyle = backgrounds[style.backgroundType];
      const padX = 12 * scale;
      const padY = 6 * scale;
      ctx.beginPath();
      ctx.roundRect(startX - padX, -fontSize / 2 - padY, totalWidth + padX * 2, fontSize + padY * 2, 6 * scale);
      ctx.fill();
    }

    measuredWords.forEach((mw) => {
      let wordStart, wordEnd;
      if (hasPreciseTimestamps) {
        wordStart = caption.words[mw.index].start;
        wordEnd = caption.words[mw.index].end;
      } else {
        const segDuration = (caption.end - caption.start) / words.length;
        wordStart = caption.start + mw.index * segDuration;
        wordEnd = wordStart + segDuration;
      }

      const isActive = timeMs >= wordStart && timeMs < wordEnd;

      let wordColor = style.backgroundType === 'yellow' ? '#000000' : style.color;
      let scaleFactor = 1.0;

      if (isActive) {
        wordColor = style.highlightColor;
        if (style.bounceScale && style.bounceScale > 1) {
          scaleFactor = style.bounceScale;
        }
      }

      ctx.save();
      const wordCenterX = startX + mw.width / 2;
      ctx.translate(wordCenterX, 0);
      if (scaleFactor !== 1.0) {
        ctx.scale(scaleFactor, scaleFactor);
      }

      applyCanvasTextEffects(ctx, mw.word, 0, 0, wordColor, style, scale);

      ctx.restore();
      startX += mw.width + spaceWidth;
    });
  } else {
    const metrics = ctx.measureText(text);
    const totalWidth = metrics.width;

    if (hasBackground) {
      ctx.fillStyle = backgrounds[style.backgroundType];
      const padX = 12 * scale;
      const padY = 6 * scale;
      ctx.beginPath();
      ctx.roundRect(-totalWidth / 2 - padX, -fontSize / 2 - padY, totalWidth + padX * 2, fontSize + padY * 2, 6 * scale);
      ctx.fill();
    }

    const textColor = style.backgroundType === 'yellow' ? '#000000' : style.color;
    applyCanvasTextEffects(ctx, text, 0, 0, textColor, style, scale);
  }

  ctx.restore();
}

function applyCanvasTextEffects(ctx, text, x, y, color, style, scale) {
  const outlineColor = style.outlineColor || '#000000';
  const outlineSize = (style.outlineSize || 2) * scale;

  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  if (style.outlineType === 'soft') {
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 8 * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 2 * scale;
  } else if (style.outlineType === 'glow') {
    ctx.shadowColor = style.highlightColor;
    ctx.shadowBlur = 12 * scale;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  } else if (style.outlineType === 'hard') {
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = outlineSize;
    ctx.strokeText(text, x, y);
  } else if (style.outlineType === 'outline') {
    ctx.strokeStyle = outlineColor;
    ctx.lineWidth = 4 * scale;
    ctx.strokeText(text, x, y);
  } else if (style.outlineType === 'anaglyph') {
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.8)';
    ctx.fillText(text, x + 3 * scale, y + 3 * scale);
    ctx.fillStyle = 'rgba(6, 182, 212, 0.8)';
    ctx.fillText(text, x - 3 * scale, y - 3 * scale);
    ctx.restore();
  }

  ctx.fillStyle = color;
  ctx.fillText(text, x, y);

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 0;
}
