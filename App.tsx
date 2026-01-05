import React, { useState } from 'react';
import { AppMode, ChatMessage } from './types';
import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { TranslatorView } from './features/TranslatorView';
import { VoiceView } from './features/VoiceView';
import { ImageView } from './features/ImageView';
import { ChatView } from './features/ChatView';

const App: React.FC = () => {
  const [activeMode, setActiveMode] = useState<AppMode>(AppMode.TRANSLATOR);
  
  // Lifted Chat State: Keeps messages alive when switching modes
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: "Hello! I'm your bilingual assistant. I can help you in English or Telugu. \n\nనమస్కారం! నేను మీకు సహాయం చేయగలను.",
    }
  ]);

  const renderContent = () => {
    switch (activeMode) {
      case AppMode.TRANSLATOR:
        return <TranslatorView setMode={setActiveMode} />;
      case AppMode.VOICE:
        return <VoiceView />;
      case AppMode.IMAGE:
        return <ImageView />;
      case AppMode.CHAT:
        return <ChatView messages={chatMessages} setMessages={setChatMessages} />;
      default:
        return <TranslatorView setMode={setActiveMode} />;
    }
  };

  return (
    <div className="flex flex-col h-screen w-full max-w-md mx-auto bg-light shadow-2xl overflow-hidden relative">
      <Header />
      
      <main className="flex-grow overflow-hidden relative">
        {renderContent()}
      </main>

      <Navigation activeMode={activeMode} setMode={setActiveMode} />
    </div>
  );
};

export default App;
