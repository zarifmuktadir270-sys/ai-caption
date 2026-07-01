import React from 'react';
import { Sparkles } from 'lucide-react';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 h-14 bg-bg/90 backdrop-blur-md border-b border-borderCustom flex items-center justify-between px-6">
      <div className="flex items-center gap-2">
        <span className="font-outfit font-extrabold text-xl bg-gradient-to-r from-accent to-greenCustom bg-clip-text text-transparent tracking-tight">
          CaptionAI
        </span>
        <sup className="text-[9px] font-bold tracking-wider bg-accent/20 border border-accent/40 text-accent px-1.5 py-0.5 rounded-full select-none">
          Beta
        </sup>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-xs font-semibold tracking-wider bg-greenG border border-greenCustom/30 text-greenCustom px-2.5 py-1 rounded-full flex items-center gap-1.5">
          <Sparkles className="w-3 h-3" />
          Sarvam AI Speech
        </span>
        <span className="text-xs text-textCustom3 font-medium hidden sm:inline">
          Powered by Sarvam API
        </span>
      </div>
    </header>
  );
}
