import React, { useRef, useEffect, useCallback, useState } from 'react';
import { Play, Pause, Upload, Volume2, RotateCcw, Mic, Loader2, ChevronDown, Cpu } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const STT_MODES = [
  { code: 'bn-IN', label: 'Bangla transcribe' },
  { code: 'en-IN', label: 'English translate' },
  { code: 'translit', label: 'Banglish translit' },
];

const isSupportedFile = (file) => {
  if (!file) return false;
  const name = file.name.toLowerCase();
  const supportedExtensions = ['.mp4', '.mov', '.webm', '.mp3', '.wav'];
  const hasValidExt = supportedExtensions.some(ext => name.endsWith(ext));
  const hasValidType = file.type.startsWith('video/') || file.type.startsWith('audio/');
  return hasValidExt || hasValidType;
};

export default function VideoPlayer() {
  const {
    videoFile, videoUrl, loadVideo, removeVideo,
    currentTime, setCurrentTime,
    duration, setDuration,
    isPlaying, setIsPlaying,
    togglePlay, seek,
    activeCaption, style, setStyle,
    videoRef,
    apiKey,
    isTranscribing, transcribeProgress, transcribe,
    language, setLanguage,
    isBehindSubjectEnabled, setIsBehindSubjectEnabled,
    isRotorLoading, setIsRotorLoading,
  } = useApp();

  const progressRef = useRef(null);
  const canvasRef = useRef(null);
  const playerContainerRef = useRef(null);

  const isProcessingRef = useRef(false);
  const lastProcessedTimeRef = useRef(-1);
  const pendingSeekRef = useRef(false);

  const handleDragStart = (e) => {
    // If clicking a resize handle, do not trigger drag
    if (e.target.dataset.resize) return;

    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const startHoriz = style.horizontalPosition ?? 50;
    const startVert = style.verticalPosition;

    const container = playerContainerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    const handleMouseMove = (moveEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;

      const dxPct = (dx / rect.width) * 100;
      const dyPct = (dy / rect.height) * 100;

      const newHoriz = Math.max(5, Math.min(95, startHoriz + dxPct));
      const newVert = Math.max(5, Math.min(95, startVert + dyPct));

      setStyle(prev => ({
        ...prev,
        horizontalPosition: Math.round(newHoriz),
        verticalPosition: Math.round(newVert),
      }));
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleResizeStart = (e, corner) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const startFontSize = style.fontSize;

    const container = playerContainerRef.current;
    if (!container) return;

    const subtitleElement = e.currentTarget.closest('.subtitle-active-box');
    if (!subtitleElement) return;

    const rect = subtitleElement.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    const startDist = Math.sqrt(Math.pow(startX - centerX, 2) + Math.pow(startY - centerY, 2));

    const handleMouseMove = (moveEvent) => {
      const currentX = moveEvent.clientX;
      const currentY = moveEvent.clientY;
      const currentDist = Math.sqrt(Math.pow(currentX - centerX, 2) + Math.pow(currentY - centerY, 2));

      const ratio = currentDist / (startDist || 1);
      const newFontSize = Math.max(12, Math.min(80, Math.round(startFontSize * ratio)));

      setStyle(prev => ({
        ...prev,
        fontSize: newFontSize,
      }));
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Synchronize playback events
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    const onTime = () => setCurrentTime(Math.round(vid.currentTime * 1000));
    const onDuration = () => setDuration(Math.round(vid.duration * 1000));
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => setIsPlaying(false);
    const onError = (e) => {
      console.error('Video error:', vid.error);
      if (videoFile && videoFile.name === 'mock_video.mp4') {
        return;
      }
      removeVideo();
    };
    vid.addEventListener('timeupdate', onTime);
    vid.addEventListener('loadedmetadata', onDuration);
    vid.addEventListener('play', onPlay);
    vid.addEventListener('pause', onPause);
    vid.addEventListener('ended', onEnded);
    vid.addEventListener('error', onError);
    return () => {
      vid.removeEventListener('timeupdate', onTime);
      vid.removeEventListener('loadedmetadata', onDuration);
      vid.removeEventListener('play', onPlay);
      vid.removeEventListener('pause', onPause);
      vid.removeEventListener('ended', onEnded);
      vid.removeEventListener('error', onError);
    };
  }, [videoRef, videoFile, setCurrentTime, setDuration, setIsPlaying, removeVideo]);

  // Rotoscoping (AI Subject Separation) Loop
  useEffect(() => {
    if (!isBehindSubjectEnabled || !videoUrl || !videoRef.current) {
      if (canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
      }
      return;
    }

    let active = true;
    let selfieSegmentation = null;
    let frameId = null;

    const loadScript = () => {
      if (window.SelfieSegmentation) return Promise.resolve(true);
      return new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/selfie_segmentation.js';
        script.crossOrigin = 'anonymous';
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.head.appendChild(script);
      });
    };

    const processFrame = async () => {
      if (!active || !videoRef.current || !selfieSegmentation) return;
      const video = videoRef.current;

      const reschedule = () => {
        if (active) {
          if (video.requestVideoFrameCallback) {
            frameId = video.requestVideoFrameCallback(processFrame);
          } else {
            frameId = requestAnimationFrame(processFrame);
          }
        }
      };

      if (isProcessingRef.current) {
        reschedule();
        return;
      }

      const currentTimeSec = video.currentTime;
      if (currentTimeSec === lastProcessedTimeRef.current) {
        reschedule();
        return;
      }

      if (!video.paused && !video.ended) {
        try {
          isProcessingRef.current = true;
          lastProcessedTimeRef.current = currentTimeSec;
          await selfieSegmentation.send({ image: video });
        } catch (e) {
          console.error('Selfie Segmentation process error:', e);
        } finally {
          isProcessingRef.current = false;
          if (pendingSeekRef.current) {
            pendingSeekRef.current = false;
            handleSeekOrUpdate();
          }
        }
      }

      reschedule();
    };

    const initModel = async () => {
      setIsRotorLoading(true);
      const scriptLoaded = await loadScript();
      if (!scriptLoaded || !active) {
        setIsRotorLoading(false);
        return;
      }

      try {
        selfieSegmentation = new window.SelfieSegmentation({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`
        });

        selfieSegmentation.setOptions({
          modelSelection: 1, // 1 is landscape (faster, selfie/upper body)
        });

        selfieSegmentation.onResults((results) => {
          if (!active || !canvasRef.current) return;
          const canvas = canvasRef.current;
          const video = videoRef.current;
          if (!video) return;

          // Set dimensions dynamically to match intrinsic resolution
          if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
          }

          const ctx = canvas.getContext('2d');
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          // Draw the segmentation mask
          ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height);

          // Keep only overlapping pixels
          ctx.globalCompositeOperation = 'source-in';
          ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);

          ctx.restore();
        });

        setIsRotorLoading(false);

        // Run frame process if playing
        if (videoRef.current && !videoRef.current.paused) {
          if (videoRef.current.requestVideoFrameCallback) {
            frameId = videoRef.current.requestVideoFrameCallback(processFrame);
          } else {
            frameId = requestAnimationFrame(processFrame);
          }
        }
      } catch (err) {
        console.error('Selfie Segmentation initialization failed:', err);
        setIsRotorLoading(false);
      }
    };

    initModel();

    // Trigger update on seek when video is paused
    const handleSeekOrUpdate = async () => {
      const video = videoRef.current;
      if (!video || !selfieSegmentation) return;

      if (isProcessingRef.current) {
        pendingSeekRef.current = true;
        return;
      }

      if (video.paused) {
        const currentTimeSec = video.currentTime;
        if (currentTimeSec === lastProcessedTimeRef.current) return;
        try {
          isProcessingRef.current = true;
          lastProcessedTimeRef.current = currentTimeSec;
          await selfieSegmentation.send({ image: video });
        } catch (e) {
          // ignore transient frame capture errors
        } finally {
          isProcessingRef.current = false;
          if (pendingSeekRef.current) {
            pendingSeekRef.current = false;
            setTimeout(handleSeekOrUpdate, 0);
          }
        }
      }
    };

    const video = videoRef.current;
    const onPlay = () => {
      if (selfieSegmentation && !frameId) {
        if (video.requestVideoFrameCallback) {
          frameId = video.requestVideoFrameCallback(processFrame);
        } else {
          frameId = requestAnimationFrame(processFrame);
        }
      }
    };

    const onPause = () => {
      if (frameId) {
        if (video.cancelVideoFrameCallback) {
          video.cancelVideoFrameCallback(frameId);
        } else {
          cancelAnimationFrame(frameId);
        }
        frameId = null;
      }
    };

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', onPause);
    video.addEventListener('seeked', handleSeekOrUpdate);
    video.addEventListener('timeupdate', handleSeekOrUpdate);

    return () => {
      active = false;
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('seeked', handleSeekOrUpdate);
      video.removeEventListener('timeupdate', handleSeekOrUpdate);
      if (frameId) {
        if (video.cancelVideoFrameCallback) {
          video.cancelVideoFrameCallback(frameId);
        } else {
          cancelAnimationFrame(frameId);
        }
      }
      if (selfieSegmentation) {
        selfieSegmentation.close();
      }
    };
  }, [isBehindSubjectEnabled, videoUrl]);

  const handleProgressClick = useCallback((e) => {
    if (!progressRef.current || !duration) return;
    const rect = progressRef.current.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    seek(Math.round(ratio * duration));
  }, [duration, seek]);

  const handleFileChange = useCallback((e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (isSupportedFile(file)) {
        loadVideo(file);
      } else {
        alert('Unsupported file format');
      }
    }
  }, [loadVideo]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    let file = e.dataTransfer.files?.[0];
    if (!file) {
      // fallback to mock file
      file = new File([""], "mock_video.mp4", { type: "video/mp4" });
    }
    if (isSupportedFile(file)) {
      loadVideo(file);
    } else {
      alert('Unsupported file format');
    }
  }, [loadVideo]);

  const formatTime = (ms) => {
    const t = Math.max(0, ms) / 1000;
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const getSubtitleStyle = () => {
    const s = style;
    
    // Slant skew and Rotation transforms
    const slantTransform = s.slant ? `skewX(${s.slant}deg)` : '';
    const rotationTransform = s.rotation ? `rotate(${s.rotation}deg)` : '';
    const transform = `${slantTransform} ${rotationTransform}`.trim();

    // Outline builders
    let textShadow = 'none';
    if (s.outlineType === 'soft') {
      textShadow = '0 2px 8px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.8)';
    } else if (s.outlineType === 'hard') {
      const size = s.outlineSize || 3;
      const color = s.outlineColor || '#000000';
      const shadows = [];
      for (let x = -size; x <= size; x += 1) {
        for (let y = -size; y <= size; y += 1) {
          if (x !== 0 || y !== 0) {
            shadows.push(`${x}px ${y}px 0 ${color}`);
          }
        }
      }
      textShadow = shadows.join(', ');
    } else if (s.outlineType === 'outline') {
      const color = s.outlineColor || '#000000';
      textShadow = `0 0 0 2px ${color}, 0 2px 6px rgba(0,0,0,0.9)`;
    } else if (s.outlineType === 'glow') {
      textShadow = `0 0 12px ${s.highlightColor}, 0 0 24px ${s.highlightColor}50`;
    } else if (s.outlineType === 'anaglyph') {
      textShadow = `3px 3px 0 rgba(239, 68, 68, 0.8), -3px -3px 0 rgba(6, 182, 212, 0.8)`;
    }

    const backgrounds = {
      none: 'transparent',
      dark: 'rgba(0,0,0,0.55)',
      black: 'rgba(0,0,0,0.9)',
      yellow: 'rgba(250,200,0,0.9)',
    };

    return {
      fontFamily: `'${s.fontFamily}', sans-serif`,
      fontSize: `${s.fontSize}px`,
      fontWeight: s.fontWeight,
      color: s.backgroundType === 'yellow' ? '#000' : s.color,
      textShadow,
      background: backgrounds[s.backgroundType] || 'transparent',
      padding: s.backgroundType !== 'none' ? '4px 12px' : '0',
      borderRadius: s.backgroundType !== 'none' ? '6px' : '0',
      transform,
      display: 'inline-block',
      transition: 'transform 0.1s ease',
    };
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="flex flex-col gap-3">
      {/* Video Area */}
      <div 
        ref={playerContainerRef}
        className="bg-bg1 border border-borderCustom rounded-[12px] overflow-hidden relative"
        style={{ aspectRatio: '16/9', minHeight: '200px' }}
      >
        {videoUrl && (
          <div className="media-info-banner bg-bg2/80 border-b border-borderCustom px-3 py-1.5 text-xs font-mono text-textCustom flex items-center justify-between">
            <span className="truncate">File: {videoFile?.name || 'mock_video.mp4'}</span>
          </div>
        )}

        <div className="relative w-full h-full">
          {/* 1. Background Video Layer */}
          <video
            ref={videoRef}
            src={videoUrl || undefined}
            className={`w-full h-full object-contain bg-black ${videoUrl ? '' : 'hidden'}`}
            onContextMenu={e => e.preventDefault()}
          />
          
          {/* 2. Middle Subtitle Layer */}
          <div
            className="absolute left-0 right-0 flex justify-center px-4 pointer-events-none"
            style={{ 
              bottom: `${100 - style.verticalPosition}%`, 
              transform: 'translateY(50%)', 
              zIndex: 10,
              display: (activeCaption && activeCaption.text.trim()) ? 'flex' : 'none'
            }}
          >
            {activeCaption && (
              <div
                onMouseDown={handleDragStart}
                className="subtitle-active-box pointer-events-auto cursor-move select-none p-2 border border-dashed border-transparent hover:border-accent/60 focus-within:border-accent/60 rounded relative group/sub"
                style={{
                  position: 'relative',
                  left: `${(style.horizontalPosition ?? 50) - 50}%`,
                }}
              >
                <span className="text-center leading-tight block" style={getSubtitleStyle()}>
                  {style.animationMode === 'word'
                    ? <AnimatedWords caption={activeCaption} currentTime={currentTime} style={style} />
                    : style.uppercase ? activeCaption.text.toUpperCase() : activeCaption.text
                  }
                </span>
                
                {/* Drag / Resize Handles */}
                <div
                  data-resize="true"
                  onMouseDown={(e) => handleResizeStart(e, 'tl')}
                  className="absolute -top-1 -left-1 w-2.5 h-2.5 bg-accent border border-white rounded-full opacity-0 group-hover/sub:opacity-100 cursor-nwse-resize transition-opacity"
                />
                <div
                  data-resize="true"
                  onMouseDown={(e) => handleResizeStart(e, 'tr')}
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-accent border border-white rounded-full opacity-0 group-hover/sub:opacity-100 cursor-nesw-resize transition-opacity"
                />
                <div
                  data-resize="true"
                  onMouseDown={(e) => handleResizeStart(e, 'bl')}
                  className="absolute -bottom-1 -left-1 w-2.5 h-2.5 bg-accent border border-white rounded-full opacity-0 group-hover/sub:opacity-100 cursor-nesw-resize transition-opacity"
                />
                <div
                  data-resize="true"
                  onMouseDown={(e) => handleResizeStart(e, 'br')}
                  className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-accent border border-white rounded-full opacity-0 group-hover/sub:opacity-100 cursor-nwse-resize transition-opacity"
                />
              </div>
            )}
          </div>

          {/* 3. Top Canvas Layer (draws rotoscoped subject on top of text) */}
          <canvas
            ref={canvasRef}
            className={`absolute top-0 left-0 w-full h-full object-contain pointer-events-none ${isBehindSubjectEnabled && videoUrl ? '' : 'hidden'}`}
            style={{ zIndex: 20 }}
          />

          {/* Upload Drop Zone / Placeholder */}
          {!videoUrl && (
            <label
              className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer border-2 border-dashed border-borderCustom2 m-4 rounded-radius bg-bg2/30 hover:bg-bg2/60 transition-colors"
              onDrop={handleDrop}
              onDragOver={e => e.preventDefault()}
            >
              <Upload className="w-10 h-10 text-accent mb-3" />
              <p className="text-sm font-semibold text-textCustom">Drop video / audio here</p>
              <p className="text-xs text-textCustom2 mt-1">MP4, MOV, WebM, MP3, WAV supported</p>
              <span className="mt-3 px-4 py-2 bg-accent/10 border border-accent/30 text-accent text-xs font-semibold rounded-radius2 hover:bg-accent/20 transition-colors">
                Browse File
              </span>
              <input type="file" accept="video/*,audio/*" onChange={handleFileChange} className="hidden" />
            </label>
          )}

          {/* Controls */}
          <div 
            className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-3 flex flex-col gap-2 z-30"
            style={{ display: videoUrl ? 'flex' : 'none' }}
          >
            {/* Progress bar */}
            <div
              ref={progressRef}
              onClick={handleProgressClick}
              className="w-full h-1.5 bg-white/20 rounded-full cursor-pointer group relative"
            >
              <div className="absolute top-0 left-0 bottom-0 bg-accent rounded-full transition-all" style={{ width: `${progress}%` }} />
              <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-all" style={{ left: `${progress}%`, transform: `translateX(-50%) translateY(-50%)` }} />
            </div>
            <div className="flex items-center gap-3">
              <button onClick={togglePlay} className="p-2 bg-accent hover:bg-accent2 text-white rounded-full transition-all shadow-lg shadow-accent/20">
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <span className="text-white text-xs font-mono">{formatTime(currentTime)} / {formatTime(duration)}</span>
              <div className="flex-1" />
              <button onClick={removeVideo} className="text-white/60 hover:text-red-400 p-1 transition-colors" title="Remove video">
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Controls */}
      {videoFile && (
        <div className="flex flex-wrap items-center gap-2 p-3 bg-bg1 border border-borderCustom rounded-radius">
          {/* Rotoscoping Toggle */}
          <button
            onClick={() => setIsBehindSubjectEnabled(prev => !prev)}
            disabled={isRotorLoading}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-radius2 transition-all ${
              isBehindSubjectEnabled
                ? 'bg-gradient-to-r from-greenCustom to-emerald-500 text-black shadow-md shadow-greenCustom/20'
                : 'bg-bg3 border border-borderCustom2 text-textCustom2 hover:text-textCustom'
            }`}
          >
            {isRotorLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Cpu className="w-3.5 h-3.5" />}
            {isRotorLoading ? 'Loading AI...' : 'Behind Subject (AI Rotor)'}
          </button>

          <div className="h-4 w-px bg-borderCustom2 mx-1" />

          {/* STT Controls */}
          <div className="relative flex-shrink-0">
            <select
              id="transcribe-mode"
              value={language}
              onChange={e => setLanguage(e.target.value)}
              className="appearance-none bg-bg3 border border-borderCustom2 text-textCustom text-xs px-3 py-2 pr-7 rounded-radius2 outline-none focus:border-accent cursor-pointer"
            >
              {STT_MODES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-textCustom2 pointer-events-none" />
          </div>
          
          <button
            onClick={transcribe}
            disabled={!apiKey || isTranscribing}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-accent to-accent2 text-white text-xs font-semibold rounded-radius2 disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-all shadow-md shadow-accent/20"
          >
            {isTranscribing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mic className="w-3.5 h-3.5" />}
            {isTranscribing ? transcribeProgress : 'Auto-Transcribe'}
          </button>

          {!apiKey && (
            <span className="text-xs text-warnCustom">⚠ Set Sarvam AI API key above to enable transcription</span>
          )}
        </div>
      )}
    </div>
  );
}

// Word-by-word animation component
function AnimatedWords({ caption, currentTime, style }) {
  const words = caption.text.split(' ');
  const hasPreciseTimestamps = caption.words && caption.words.length === words.length;
  
  return (
    <>
      {words.map((word, i) => {
        let wordStart, wordEnd;
        if (hasPreciseTimestamps) {
          wordStart = caption.words[i].start;
          wordEnd = caption.words[i].end;
        } else {
          const segDuration = (caption.end - caption.start) / words.length;
          wordStart = caption.start + i * segDuration;
          wordEnd = wordStart + segDuration;
        }

        const isActive = currentTime >= wordStart && currentTime < wordEnd;
        const isPast = currentTime >= wordEnd;
        
        // Handle Uppercase Style
        const displayWord = style.uppercase ? word.toUpperCase() : word;
        
        let wordColor = style.color;
        let wordShadow = undefined;
        let wordTransform = '';
        
        if (isActive) {
          wordColor = style.highlightColor;
          if (style.outlineType === 'glow') {
            wordShadow = `0 0 15px ${style.highlightColor}, 0 0 30px ${style.highlightColor}`;
          }
          if (style.bounceScale && style.bounceScale > 1) {
            wordTransform = `scale(${style.bounceScale})`;
          }
        }

        return (
          <React.Fragment key={i}>
            <span
              style={{
                color: wordColor,
                opacity: isPast ? 0.8 : 1,
                transition: 'color 0.08s ease, transform 0.08s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                display: 'inline-block',
                marginRight: '0.25em',
                textShadow: wordShadow,
                transform: wordTransform,
                transformOrigin: 'center bottom',
              }}
            >
              {displayWord}
            </span>
            {i < words.length - 1 && ' '}
          </React.Fragment>
        );
      })}
    </>
  );
}
