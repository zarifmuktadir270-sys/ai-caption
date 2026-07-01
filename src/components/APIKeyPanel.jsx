import React, { useState } from 'react';
import { Key, Check, Trash2, ShieldCheck, ExternalLink } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

export default function APIKeyPanel() {
  const { apiKey, saveApiKey } = useApp();
  const [inputVal, setInputVal] = useState(apiKey || '');
  const [isSaved, setIsSaved] = useState(!!apiKey);

  const handleSave = () => {
    const key = inputVal.trim();
    if (key) {
      saveApiKey(key);
      setIsSaved(true);
    }
  };

  const handleClear = () => {
    saveApiKey('');
    setInputVal('');
    setIsSaved(false);
  };

  return (
    <div className={`p-4 rounded-[12px] border transition-all duration-300 ${
      isSaved
        ? 'bg-greenCustom/5 border-greenCustom/20'
        : 'bg-gradient-to-r from-accent/5 to-greenCustom/5 border-accent/20'
    }`}>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex gap-3 items-center">
          <div className={`p-2 rounded-radius2 flex-shrink-0 ${isSaved ? 'bg-greenCustom/10 text-greenCustom' : 'bg-accent/10 text-accent'}`}>
            {isSaved ? <ShieldCheck className="w-5 h-5" /> : <Key className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-textCustom">
              {isSaved ? 'Sarvam AI API Key Configured' : 'Setup Sarvam AI API Key'}
            </h3>
            <p className="text-[11px] text-textCustom2 mt-0.5">
              Required for auto-transcription.{' '}
              <a href="https://app.sarvam.ai/" target="_blank" rel="noreferrer" className="text-accent hover:underline inline-flex items-center gap-0.5">
                Get key <ExternalLink className="w-3 h-3" />
              </a>
            </p>
          </div>
        </div>

        <div className="flex gap-2 w-full md:w-auto items-center">
          <input
            type="password"
            value={inputVal}
            onChange={e => { setInputVal(e.target.value); setIsSaved(false); }}
            onKeyDown={e => { if (e.key === 'Enter') handleSave(); }}
            placeholder="Enter Sarvam AI API key..."
            className="flex-1 md:w-72 bg-bg3 border border-borderCustom2 text-textCustom text-xs px-3.5 py-2.5 rounded-radius2 outline-none focus:border-accent transition-colors"
          />
          {isSaved ? (
            <button
              onClick={handleClear}
              className="px-3.5 py-2.5 bg-dangerCustom/10 text-dangerCustom hover:bg-dangerCustom/20 border border-dangerCustom/20 rounded-radius2 text-xs font-semibold flex items-center gap-1.5 transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={!inputVal.trim()}
              className="px-4 py-2.5 bg-gradient-to-r from-accent to-accent2 text-white hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed rounded-radius2 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-accent/10"
            >
              <Check className="w-3.5 h-3.5" />
              Save
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
