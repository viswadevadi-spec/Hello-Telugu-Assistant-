import React, { useState } from 'react';
import { ArrowRightLeft, Copy, Speaker, Star, Camera, PenTool, Mic } from 'lucide-react';
import { Language, AppMode } from '../types';
import { LanguageSelector } from '../components/LanguageSelector';
import { translateText, generateSpeech } from '../services/geminiService';
import { playPcmAudio } from '../services/audioUtils';

interface Props {
  setMode: (mode: AppMode) => void;
}

export const TranslatorView: React.FC<Props> = ({ setMode }) => {
  const [sourceLang, setSourceLang] = useState<Language>(Language.ENGLISH);
  const [targetLang, setTargetLang] = useState<Language>(Language.TELUGU);
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setInputText(translatedText);
    setTranslatedText(inputText);
  };

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    setIsLoading(true);
    try {
      const result = await translateText(inputText, sourceLang, targetLang);
      setTranslatedText(result);
    } catch (e) {
      alert("Failed to translate. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayAudio = async (text: string, lang: Language) => {
    if (!text || isPlaying) return;
    setIsPlaying(true);
    try {
      const audioData = await generateSpeech(text, lang);
      if (audioData) {
        await playPcmAudio(audioData);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPlaying(false);
    }
  };

  return (
    <div className="flex flex-col h-full pb-24 px-4 pt-4 gap-4 overflow-y-auto">
      {/* Language Header */}
      <div className="flex justify-between items-center bg-light p-1 rounded-full mx-2">
        <LanguageSelector selected={sourceLang} />
        <button 
          onClick={handleSwap}
          className="bg-white p-2 rounded-full shadow-sm text-primary hover:bg-blue-50 transition-colors"
        >
          <ArrowRightLeft size={18} />
        </button>
        <LanguageSelector selected={targetLang} />
      </div>

      {/* Input Card */}
      <div className="bg-white rounded-2xl shadow-sm p-4 min-h-[160px] flex flex-col relative group border border-transparent focus-within:border-primary/20 transition-all">
        <textarea
          className="w-full h-full resize-none outline-none text-lg text-dark bg-transparent placeholder-gray-300"
          placeholder="Type or paste text..."
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleTranslate();
            }
          }}
        />
        {inputText && (
          <div className="absolute top-2 right-2 flex gap-2">
             <button 
              onClick={() => setInputText('')}
              className="p-1.5 text-gray-300 hover:text-gray-500"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* Translate Action (Visible when text present) */}
      {inputText && !translatedText && (
        <button 
          onClick={handleTranslate}
          disabled={isLoading}
          className="w-full py-3 bg-gradient-to-r from-primary to-accent text-white font-semibold rounded-xl shadow-md active:scale-95 transition-transform flex justify-center items-center gap-2"
        >
          {isLoading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            'Translate'
          )}
        </button>
      )}

      {/* Output Card */}
      {translatedText && (
        <div className="bg-primary/5 rounded-2xl shadow-sm p-4 min-h-[140px] flex flex-col border border-primary/10">
          <p className="text-lg text-dark flex-grow leading-relaxed font-medium">
            {translatedText}
          </p>
          
          <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-100">
            <div className="flex gap-1">
              <button 
                onClick={() => handlePlayAudio(translatedText, targetLang)}
                disabled={isPlaying}
                className={`p-2 rounded-full hover:bg-white transition-colors ${isPlaying ? 'text-accent animate-pulse' : 'text-gray-500'}`}
              >
                <Speaker size={20} />
              </button>
              <button className="p-2 text-gray-500 hover:bg-white rounded-full transition-colors" onClick={() => navigator.clipboard.writeText(translatedText)}>
                <Copy size={18} />
              </button>
            </div>
            <button className="p-2 text-gray-400 hover:text-warning hover:bg-white rounded-full transition-colors">
              <Star size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Quick Actions (Floating or bottom of content) */}
      {!translatedText && (
        <div className="grid grid-cols-3 gap-3 mt-auto mb-4">
           <button className="flex flex-col items-center justify-center bg-white p-4 rounded-xl shadow-sm gap-2 active:bg-gray-50 transition-colors">
              <div className="bg-dark p-3 rounded-full text-white">
                <PenTool size={20} />
              </div>
              <span className="text-sm font-medium text-dark">Write</span>
           </button>
           <button 
            onClick={() => setMode(AppMode.VOICE)}
            className="flex flex-col items-center justify-center bg-white p-4 rounded-xl shadow-sm gap-2 active:bg-gray-50 transition-colors"
           >
              <div className="bg-accent p-3 rounded-full text-white shadow-lg shadow-blue-200">
                <Mic size={20} />
              </div>
              <span className="text-sm font-medium text-dark">Voice</span>
           </button>
           <button 
             onClick={() => setMode(AppMode.IMAGE)}
             className="flex flex-col items-center justify-center bg-white p-4 rounded-xl shadow-sm gap-2 active:bg-gray-50 transition-colors"
            >
              <div className="bg-dark p-3 rounded-full text-white">
                <Camera size={20} />
              </div>
              <span className="text-sm font-medium text-dark">Camera</span>
           </button>
        </div>
      )}
    </div>
  );
};
