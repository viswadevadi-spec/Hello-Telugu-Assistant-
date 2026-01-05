import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Volume2, Loader2, Mic } from 'lucide-react';
import { ChatMessage, Language } from '../types';
import { chatWithAI, generateSpeech, transcribeAudio } from '../services/geminiService';
import { playPcmAudio, blobToBase64 } from '../services/audioUtils';

interface FormattedTextProps {
  text: string;
  msgId: string;
  onPlay: (text: string, id: string) => void;
  playingId: string | null;
  isUser: boolean;
}

// Helper to clean and format text with inline audio controls
const FormattedText: React.FC<FormattedTextProps> = ({ text, msgId, onPlay, playingId, isUser }) => {
  // Split by newlines to handle paragraphs/bullets
  const lines = text.split('\n');

  return (
    <div className="space-y-2">
      {lines.map((line, lineIndex) => {
        // Remove markdown headers (###, ##, etc) and trim whitespace
        let cleanLine = line.replace(/^#{1,6}\s*/, '').trim();
        
        if (!cleanLine) return null;

        // Handle bullet points (match * or - or 1. at start followed by space)
        const bulletRegex = /^(\*|-|\d+\.)\s+/;
        const isBullet = bulletRegex.test(cleanLine);
        
        // Parse bold markers (**text**)
        const parts = cleanLine.split(/(\*\*.*?\*\*)/g);
        
        const content = parts.map((part, partIndex) => {
          if (part.startsWith('**') && part.endsWith('**')) {
            return <strong key={partIndex} className="font-bold text-inherit">{part.slice(2, -2)}</strong>;
          }
          return <span key={partIndex}>{part}</span>;
        });

        // Unique ID for this specific line
        const lineId = `${msgId}-${lineIndex}`;
        const isPlaying = playingId === lineId;

        return (
          <div key={lineIndex} className={`flex items-start gap-2.5 group ${isBullet ? 'pl-1' : ''}`}>
             
             <div className="flex-grow flex flex-col gap-1 min-w-0">
               <p className="leading-relaxed break-words whitespace-pre-wrap">
                 {content}
                 
                 {/* Inline Audio Button at the end of the sentence/block */}
                 <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlay(cleanLine, lineId);
                    }}
                    disabled={playingId !== null && !isPlaying}
                    className={`inline-flex items-center justify-center align-middle ml-2 p-1 rounded-full transition-all duration-200 ${
                      isUser 
                        ? 'bg-white/20 hover:bg-white/30 text-white' 
                        : 'bg-gray-100 hover:bg-blue-50 text-gray-500 hover:text-primary'
                    } ${isPlaying ? 'scale-110 ring-2 ring-warning' : 'scale-100'}`}
                    title="Play audio"
                    aria-label="Play audio for this sentence"
                 >
                   {isPlaying ? (
                     <Loader2 size={12} className="animate-spin text-warning" />
                   ) : (
                     <Volume2 size={12} className={isPlaying ? 'text-warning' : 'opacity-80'} />
                   )}
                 </button>
               </p>
             </div>
          </div>
        );
      })}
    </div>
  );
};

interface ChatViewProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
}

export const ChatView: React.FC<ChatViewProps> = ({ messages, setMessages }) => {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null); // Tracks "msgId-lineIndex"
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  
  // Track if component is mounted to prevent state updates after navigation
  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      // Cleanup recorder if active
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isRecording]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      // Convert history for Gemini
      const history = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await chatWithAI(userMsg.text, history);

      // Note: We intentionally update setMessages even if unmounted so history is saved in App
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText
      };
      setMessages(prev => [...prev, botMsg]);

    } catch (e) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: "Sorry, I'm having trouble connecting right now. Please try again."
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      // Only update local UI state if still mounted
      if (isMounted.current) {
        setIsTyping(false);
      }
    }
  };

  const handlePlayLine = async (text: string, lineId: string) => {
    if (playingId) return; // Prevent multiple streams
    
    setPlayingId(lineId);
    
    // Detect Language: Check for Telugu characters
    const hasTelugu = /[\u0C00-\u0C7F]/.test(text);
    const lang = hasTelugu ? Language.TELUGU : Language.ENGLISH;

    try {
      const audioData = await generateSpeech(text, lang);
      if (audioData && isMounted.current) {
        await playPcmAudio(audioData);
      }
    } catch (e) {
      console.error("Audio playback error", e);
    } finally {
      if (isMounted.current) {
        setPlayingId(null);
      }
    }
  };

  // Voice Recording Logic
  const handleMicClick = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop()); // Stop mic
        
        try {
          // Temporarily show generic loading if needed, or just let user wait
          const base64 = await blobToBase64(blob);
          const transcript = await transcribeAudio(base64, 'audio/webm');
          
          if (transcript && isMounted.current) {
            setInput(prev => {
              const clean = prev.trim();
              return clean ? `${clean} ${transcript}` : transcript;
            });
          }
        } catch (e) {
          console.error("Transcription error", e);
        }
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Mic access denied", err);
      alert("Microphone access is required for voice input.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex-grow overflow-y-auto px-4 pt-4 pb-24 space-y-4 scrollbar-hide">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
              <div className={`flex max-w-[90%] gap-2 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${isUser ? 'bg-dark' : 'bg-primary'}`}>
                  {isUser ? <User size={14} className="text-white" /> : <Bot size={14} className="text-white" />}
                </div>
                <div 
                  className={`p-4 rounded-2xl text-sm shadow-sm ${
                    isUser 
                      ? 'bg-gradient-to-br from-primary to-accent text-white rounded-tr-none' 
                      : 'bg-white text-dark rounded-tl-none'
                  }`}
                >
                  <FormattedText 
                    text={msg.text} 
                    msgId={msg.id}
                    onPlay={handlePlayLine}
                    playingId={playingId}
                    isUser={isUser}
                  />
                </div>
              </div>
            </div>
          );
        })}
        
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-white p-4 rounded-2xl rounded-tl-none shadow-sm flex gap-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="absolute bottom-[80px] left-0 right-0 px-4 bg-transparent">
        <div className="flex items-center gap-2 bg-white p-2 rounded-full shadow-lg border border-gray-100">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={isRecording ? "Listening..." : "Type a message..."}
            disabled={isRecording}
            className={`flex-grow bg-transparent px-4 py-2 outline-none text-dark placeholder-gray-400 ${isRecording ? 'animate-pulse' : ''}`}
          />
          
          {/* Voice Input Button */}
          <button 
            onClick={handleMicClick}
            className={`p-3 rounded-full transition-all duration-200 flex-shrink-0 ${
              isRecording 
                ? 'bg-red-50 text-error animate-pulse ring-2 ring-error/20' 
                : 'bg-gray-50 text-gray-500 hover:text-primary hover:bg-blue-50'
            }`}
            title="Voice input"
          >
            <Mic size={20} className={isRecording ? "animate-bounce" : ""} />
          </button>

          <button 
            onClick={handleSend}
            disabled={(!input.trim() && !isRecording) || isTyping}
            className={`p-3 rounded-full transition-colors ${
              input.trim() ? 'bg-primary text-white' : 'bg-gray-100 text-gray-400'
            }`}
          >
            <Send size={20} />
          </button>
        </div>
      </div>
    </div>
  );
};
