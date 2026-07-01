import React, { useState } from 'react';
import { AppProvider } from './context/AppContext.jsx';
import Navbar from './components/Navbar.jsx';
import APIKeyPanel from './components/APIKeyPanel.jsx';
import VideoPlayer from './components/VideoPlayer.jsx';
import SubtitleList from './components/SubtitleList.jsx';
import StyleSelector from './components/StyleSelector.jsx';
import ExportPanel from './components/ExportPanel.jsx';
import Timeline from './components/Timeline.jsx';
import { FileText, Palette, Timer } from 'lucide-react';

function EditorShell() {
  const [activeTab, setActiveTab] = useState('editor');

  const tabs = [
    { id: 'editor', label: 'Editor', icon: FileText },
    { id: 'design', label: 'Design', icon: Palette },
  ];

  return (
    <div className="min-h-screen bg-bg text-textCustom font-sans flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[1440px] w-full mx-auto p-4 md:p-6 flex flex-col gap-4">
        {/* API Key */}
        <APIKeyPanel />

        {/* Main layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left: Video + Export */}
          <div className="xl:col-span-7 flex flex-col gap-4">
            <VideoPlayer />
            <ExportPanel />
          </div>

          {/* Right: Editor tabs */}
          <div className="xl:col-span-5 bg-bg1 border border-borderCustom rounded-[12px] p-4 flex flex-col"
            style={{ minHeight: '600px', maxHeight: '760px' }}>
            {/* Tab bar */}
            <div className="flex border-b border-borderCustom mb-4 flex-shrink-0">
              {tabs.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab(id)}
                  className={`flex-1 pb-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 border-b-2 transition-all ${
                    activeTab === id
                      ? 'border-accent text-accent'
                      : 'border-transparent text-textCustom2 hover:text-textCustom'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 min-h-0 overflow-hidden">
              {activeTab === 'editor' && <SubtitleList />}
              {activeTab === 'design' && <StyleSelector />}
            </div>
          </div>
        </div>

        {/* Timeline */}
        <Timeline />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <EditorShell />
    </AppProvider>
  );
}
