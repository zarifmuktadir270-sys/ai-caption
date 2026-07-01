import React from 'react';
import { Type, Paintbrush, Sliders, Bold, Zap, AlignCenter, Sparkles, RotateCw, Italic } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const FONTS = [
  { name: 'Noto Sans Bengali', value: 'Noto Sans Bengali' },
  { name: 'Hind Siliguri', value: 'Hind Siliguri' },
  { name: 'Baloo Da 2', value: 'Baloo Da 2' },
  { name: 'Galada (Cursive)', value: 'Galada' },
  { name: 'Atma', value: 'Atma' },
  { name: 'Mitra One', value: 'Mitra One' },
  { name: 'Noto Serif Bengali', value: 'Noto Serif Bengali' },
  { name: 'Inter (English)', value: 'Inter' },
  { name: 'Outfit (English)', value: 'Outfit' },
  { name: 'Lilita One (Viral Pop)', value: 'Lilita One' },
  { name: 'Montserrat (TikTok)', value: 'Montserrat' },
  { name: 'Archivo Black (Heavy)', value: 'Archivo Black' },
];

const COLORS = [
  { name: 'White', value: '#FFFFFF' },
  { name: 'Yellow', value: '#FCD34D' },
  { name: 'Green', value: '#22d3a0' },
  { name: 'Cyan', value: '#22d3ee' },
  { name: 'Red', value: '#FF4444' },
  { name: 'Pink', value: '#f472b6' },
];

const HIGHLIGHT_COLORS = [
  { name: 'Purple', value: '#7c6bf5' },
  { name: 'Yellow', value: '#FCD34D' },
  { name: 'Green', value: '#22d3a0' },
  { name: 'Red', value: '#FF4444' },
  { name: 'White', value: '#FFFFFF' },
];

const OUTLINES = ['none', 'soft', 'hard', 'outline', 'glow', 'anaglyph'];
const BACKGROUNDS = ['none', 'dark', 'black', 'yellow'];
const FONT_WEIGHTS = [400, 500, 600, 700, 800, 900];
const ANIMATIONS = ['none', 'word', 'block'];

const PRESETS = [
  {
    id: 'tiktok',
    name: 'TikTok Viral',
    desc: 'Bold Montserrat with active green pop',
    style: {
      preset: 'tiktok',
      fontFamily: 'Montserrat',
      fontSize: 34,
      color: '#FFFFFF',
      highlightColor: '#22c55e',
      fontWeight: 900,
      uppercase: true,
      slant: 0,
      rotation: 0,
      bounceScale: 1.15,
      outlineType: 'hard',
      outlineSize: 3,
      outlineColor: '#000000',
      backgroundType: 'none',
      animationMode: 'word',
    }
  },
  {
    id: 'mrbeast',
    name: 'MrBeast Pop',
    desc: 'Tilt yellow with thick outline & bounce',
    style: {
      preset: 'mrbeast',
      fontFamily: 'Lilita One',
      fontSize: 36,
      color: '#FCD34D',
      highlightColor: '#FFFFFF',
      fontWeight: 800,
      uppercase: true,
      slant: -6,
      rotation: -3,
      bounceScale: 1.25,
      outlineType: 'hard',
      outlineSize: 4,
      outlineColor: '#000000',
      backgroundType: 'none',
      animationMode: 'word',
    }
  },
  {
    id: 'anaglyph',
    name: 'Anaglyph 3D',
    desc: 'Red-cyan 3D stereoscopic split shadow',
    style: {
      preset: 'anaglyph',
      fontFamily: 'Archivo Black',
      fontSize: 32,
      color: '#FFFFFF',
      highlightColor: '#22d3ee',
      fontWeight: 800,
      uppercase: true,
      slant: 0,
      rotation: 2,
      bounceScale: 1.2,
      outlineType: 'anaglyph',
      outlineSize: 0,
      outlineColor: '#000000',
      backgroundType: 'none',
      animationMode: 'word',
    }
  },
  {
    id: 'minimalist',
    name: 'Minimalist Glow',
    desc: 'Outfit typeface with soft indigo glow',
    style: {
      preset: 'minimalist',
      fontFamily: 'Outfit',
      fontSize: 26,
      color: '#FFFFFF',
      highlightColor: '#818cf8',
      fontWeight: 500,
      uppercase: false,
      slant: 0,
      rotation: 0,
      bounceScale: 1.0,
      outlineType: 'glow',
      outlineSize: 0,
      outlineColor: '#000000',
      backgroundType: 'none',
      animationMode: 'block',
    }
  },
  {
    id: 'karaoke',
    name: 'Karaoke Pop',
    desc: 'Soft Bengali font with outlines',
    style: {
      preset: 'karaoke',
      fontFamily: 'Hind Siliguri',
      fontSize: 28,
      color: '#E2E8F0',
      highlightColor: '#A855F7',
      fontWeight: 700,
      uppercase: false,
      slant: 0,
      rotation: 0,
      bounceScale: 1.05,
      outlineType: 'soft',
      outlineSize: 2,
      outlineColor: '#000000',
      backgroundType: 'none',
      animationMode: 'word',
    }
  },
  {
    id: 'hormozi',
    name: 'Hormozi',
    desc: 'Heavy font, uppercase, yellow highlight, thick outline',
    style: {
      preset: 'hormozi',
      fontFamily: 'Archivo Black',
      fontSize: 36,
      color: '#FFFFFF',
      highlightColor: '#FCD34D',
      fontWeight: 900,
      uppercase: true,
      slant: 0,
      rotation: 0,
      bounceScale: 1.2,
      outlineType: 'hard',
      outlineSize: 4,
      outlineColor: '#000000',
      backgroundType: 'none',
      animationMode: 'word',
    }
  }
];

export default function StyleSelector() {
  const { style, setStyle } = useApp();

  const set = (key, val) => setStyle(prev => ({ ...prev, [key]: val, preset: 'none' }));

  const applyPreset = (preset) => {
    setStyle(prev => ({
      ...prev,
      ...preset.style,
    }));
  };

  const getPreviewShadow = (s) => {
    if (s.outlineType === 'soft') {
      return '0 2px 8px rgba(0,0,0,0.9)';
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
      return shadows.join(', ');
    } else if (s.outlineType === 'outline') {
      const color = s.outlineColor || '#000000';
      return `0 0 0 2px ${color}`;
    } else if (s.outlineType === 'glow') {
      return `0 0 12px ${s.highlightColor}`;
    } else if (s.outlineType === 'anaglyph') {
      return `3px 3px 0 rgba(239, 68, 68, 0.8), -3px -3px 0 rgba(6, 182, 212, 0.8)`;
    }
    return 'none';
  };

  const slantTransform = style.slant ? `skewX(${style.slant}deg)` : '';
  const rotationTransform = style.rotation ? `rotate(${style.rotation}deg)` : '';
  const transform = `${slantTransform} ${rotationTransform}`.trim();

  const preview = {
    fontFamily: `'${style.fontFamily}', sans-serif`,
    fontSize: `${Math.min(style.fontSize, 20)}px`,
    fontWeight: style.fontWeight,
    color: style.backgroundType === 'yellow' ? '#000' : style.color,
    background: { none: 'transparent', dark: 'rgba(0,0,0,0.55)', black: 'rgba(0,0,0,0.9)', yellow: 'rgba(250,200,0,0.9)' }[style.backgroundType] || 'transparent',
    padding: style.backgroundType !== 'none' ? '4px 10px' : '4px 0',
    borderRadius: style.backgroundType !== 'none' ? '4px' : '0',
    textShadow: getPreviewShadow(style),
    transform,
    display: 'inline-block',
  };

  const Section = ({ icon: Icon, title, children }) => (
    <div className="flex flex-col gap-2.5">
      <label className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider flex items-center gap-1.5">
        <Icon className="w-3.5 h-3.5" />
        {title}
      </label>
      {children}
    </div>
  );

  const Chips = ({ options, value, onChange }) => (
    <div className="flex flex-wrap gap-1.5">
      {options.map(o => (
        <button
          key={typeof o === 'string' ? o : o.value}
          onClick={() => onChange(typeof o === 'string' ? o : o.value)}
          className={`px-2.5 py-1 text-[11px] font-medium rounded capitalize border transition-all ${
            (typeof o === 'string' ? o : o.value) === value
              ? 'bg-accent/15 border-accent text-accent'
              : 'bg-bg3 border-borderCustom2 text-textCustom2 hover:bg-bg4 hover:text-textCustom'
          }`}
        >
          {typeof o === 'string' ? o : o.name}
        </button>
      ))}
    </div>
  );

  const ColorPicker = ({ colors, value, onChange }) => (
    <div className="flex items-center gap-2 flex-wrap">
      {colors.map(c => (
        <button
          key={c.value}
          onClick={() => onChange(c.value)}
          className={`w-7 h-7 rounded-full border-2 transition-all ${
            value === c.value ? 'border-white scale-110 shadow-lg' : 'border-borderCustom2 hover:scale-105'
          }`}
          style={{ backgroundColor: c.value }}
          title={c.name}
        />
      ))}
      <input
        type="color"
        value={value}
        onChange={e => onChange(e.target.value)}
        className="w-7 h-7 rounded-full bg-transparent border-0 cursor-pointer p-0"
        title="Custom color"
      />
    </div>
  );

  return (
    <div className="flex flex-col gap-5 h-full overflow-y-auto pr-1">
      {/* Live Preview */}
      <div className="bg-black rounded-radius p-4 flex items-center justify-center min-h-[90px] border border-borderCustom2 overflow-hidden">
        <span style={preview} className="text-center leading-tight">
          {style.uppercase 
            ? 'আমি বাংলায় গান গাই। VIRAL CAPTION.'
            : 'আমি বাংলায় গান গাই। Viral caption.'}
        </span>
      </div>

      {/* Presets */}
      <Section icon={Sparkles} title="Viral Presets (After Effects)">
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map(p => {
            const isActive = style.preset === p.id;
            return (
              <button
                key={p.id}
                onClick={() => applyPreset(p)}
                className={`p-2.5 text-left rounded-radius border transition-all flex flex-col gap-1 ${
                  isActive
                    ? 'bg-accent/15 border-accent shadow-sm shadow-accent/10'
                    : 'bg-bg2 border-borderCustom hover:bg-bg3 hover:border-borderCustom2'
                }`}
              >
                <span className={`text-xs font-bold ${isActive ? 'text-accent' : 'text-textCustom'}`}>
                  {p.name}
                </span>
                <span className="text-[9px] text-textCustom2 leading-normal">
                  {p.desc}
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section icon={Type} title="Font Family">
        <select
          value={style.fontFamily}
          onChange={e => set('fontFamily', e.target.value)}
          className="w-full bg-bg3 border border-borderCustom2 text-textCustom text-xs p-2.5 rounded-radius2 outline-none focus:border-accent cursor-pointer"
        >
          {FONTS.map(f => <option key={f.value} value={f.value} style={{ fontFamily: f.value }}>{f.name}</option>)}
        </select>
      </Section>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2">
          <label className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider">Size (px)</label>
          <div className="flex items-center gap-2">
            <input
              type="range" min={12} max={72} value={style.fontSize}
              onChange={e => set('fontSize', parseInt(e.target.value))}
              className="flex-1 h-1.5 accent-accent cursor-pointer"
            />
            <span className="text-[11px] font-mono text-accent w-8 text-right">{style.fontSize}</span>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider">Weight</label>
          <Chips options={FONT_WEIGHTS.map(w => ({ name: String(w), value: w }))} value={style.fontWeight} onChange={v => set('fontWeight', v)} />
        </div>
      </div>

      {/* Advanced typography controls */}
      <div className="grid grid-cols-2 gap-3 p-3 bg-bg2/40 border border-borderCustom rounded-radius">
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-semibold text-textCustom2 uppercase tracking-wider flex justify-between">
            <span className="flex items-center gap-1"><Italic className="w-3 h-3" /> Slant</span>
            <span className="text-accent font-mono">{style.slant}°</span>
          </label>
          <input
            type="range" min={-20} max={20} value={style.slant}
            onChange={e => set('slant', parseInt(e.target.value))}
            className="w-full h-1 accent-accent cursor-pointer"
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-semibold text-textCustom2 uppercase tracking-wider flex justify-between">
            <span className="flex items-center gap-1"><RotateCw className="w-3 h-3" /> Rotate</span>
            <span className="text-accent font-mono">{style.rotation}°</span>
          </label>
          <input
            type="range" min={-15} max={15} value={style.rotation}
            onChange={e => set('rotation', parseInt(e.target.value))}
            className="w-full h-1 accent-accent cursor-pointer"
          />
        </div>
        <div className="col-span-2 flex items-center justify-between border-t border-borderCustom/60 pt-2.5 mt-0.5">
          <span className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider">Uppercase Text</span>
          <button
            onClick={() => set('uppercase', !style.uppercase)}
            className={`w-9 h-5 rounded-full p-0.5 transition-all ${
              style.uppercase ? 'bg-accent' : 'bg-bg3 border border-borderCustom2'
            }`}
          >
            <div className={`w-3.5 h-3.5 rounded-full bg-white transition-all transform ${
              style.uppercase ? 'translate-x-4' : 'translate-x-0'
            }`} />
          </button>
        </div>
      </div>

      <Section icon={Paintbrush} title="Text Color">
        <ColorPicker colors={COLORS} value={style.color} onChange={v => set('color', v)} />
      </Section>

      <Section icon={Zap} title="Highlight Color (Animation)">
        <ColorPicker colors={HIGHLIGHT_COLORS} value={style.highlightColor} onChange={v => set('highlightColor', v)} />
      </Section>

      <Section icon={AlignCenter} title="Animation Mode">
        <Chips options={ANIMATIONS} value={style.animationMode} onChange={v => set('animationMode', v)} />
      </Section>

      {/* Bounce Scale control */}
      {style.animationMode !== 'none' && (
        <div className="flex flex-col gap-2 p-3 bg-bg2/40 border border-borderCustom rounded-radius">
          <label className="text-[10px] font-semibold text-textCustom2 uppercase tracking-wider flex justify-between">
            <span>Bounce scale (Active Word Pop)</span>
            <span className="text-accent font-mono">{style.bounceScale}x</span>
          </label>
          <input
            type="range" min={1.0} max={1.4} step={0.05} value={style.bounceScale}
            onChange={e => set('bounceScale', parseFloat(e.target.value))}
            className="w-full h-1 accent-accent cursor-pointer"
          />
        </div>
      )}

      <Section icon={Paintbrush} title="Text Effect">
        <Chips options={OUTLINES} value={style.outlineType} onChange={v => set('outlineType', v)} />
      </Section>

      {/* Outline color and width */}
      {['hard', 'outline'].includes(style.outlineType) && (
        <div className="flex flex-col gap-3 p-3 bg-bg2/40 border border-borderCustom rounded-radius">
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-semibold text-textCustom2 uppercase tracking-wider flex justify-between">
              <span>Outline size (px)</span>
              <span className="text-accent font-mono">{style.outlineSize}px</span>
            </label>
            <input
              type="range" min={1} max={8} value={style.outlineSize}
              onChange={e => set('outlineSize', parseInt(e.target.value))}
              className="w-full h-1 accent-accent cursor-pointer"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-[10px] font-semibold text-textCustom2 uppercase tracking-wider">Outline Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={style.outlineColor || '#000000'}
                onChange={e => set('outlineColor', e.target.value)}
                className="w-7 h-7 rounded-full bg-transparent border-0 cursor-pointer p-0"
              />
              <span className="text-[11px] font-mono text-textCustom2">{style.outlineColor || '#000000'}</span>
            </div>
          </div>
        </div>
      )}

      <Section icon={Paintbrush} title="Background">
        <Chips options={BACKGROUNDS} value={style.backgroundType} onChange={v => set('backgroundType', v)} />
      </Section>

      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider flex justify-between">
          <span className="flex items-center gap-1.5"><Sliders className="w-3.5 h-3.5" /> Horizontal Position</span>
          <span className="text-accent font-mono">{style.horizontalPosition ?? 50}%</span>
        </label>
        <input
          type="range" min={0} max={100} value={style.horizontalPosition ?? 50}
          onChange={e => set('horizontalPosition', parseInt(e.target.value))}
          className="w-full h-1.5 accent-accent cursor-pointer"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-[11px] font-semibold text-textCustom2 uppercase tracking-wider flex justify-between">
          <span className="flex items-center gap-1.5"><Sliders className="w-3.5 h-3.5" /> Vertical Position</span>
          <span className="text-accent font-mono">{style.verticalPosition}%</span>
        </label>
        <input
          type="range" min={0} max={100} value={style.verticalPosition}
          onChange={e => set('verticalPosition', parseInt(e.target.value))}
          className="w-full h-1.5 accent-accent cursor-pointer"
        />
      </div>
    </div>
  );
}
