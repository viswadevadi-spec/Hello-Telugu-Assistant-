import React from 'react';
import { Home, Mic, MessageCircle, Search, Star } from 'lucide-react';
import { AppMode } from '../types';

interface NavigationProps {
  activeMode: AppMode;
  setMode: (mode: AppMode) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ activeMode, setMode }) => {
  const navItems = [
    { id: AppMode.TRANSLATOR, icon: Home, label: 'Home' },
    { id: AppMode.VOICE, icon: Mic, label: 'Voice' },
    { id: AppMode.CHAT, icon: MessageCircle, label: 'Chat' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-dark text-white pb-safe pt-2 px-6 z-50 rounded-t-xl shadow-2xl border-t border-white/10">
      <div className="flex justify-between items-center max-w-md mx-auto h-16">
        {navItems.map((item) => {
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setMode(item.id)}
              className={`flex flex-col items-center justify-center w-16 transition-all duration-200 ${
                isActive ? 'text-accent -translate-y-1' : 'text-gray-400'
              }`}
            >
              <item.icon size={24} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-xs mt-1 font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
