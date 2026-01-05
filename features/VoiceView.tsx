import React, { useState, useRef } from 'react';
import { ArrowRightLeft, Mic, Play, Pause, RefreshCw, Volume2, Download } from 'lucide-react';
import { Language } from '../types';
import { blobToBase64, playPcmAudio } from '../services/audioUtils';
import { processVoiceInput, generateSpeech } from '../services/geminiService';

export const VoiceView: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [sourceLang, setSourceLang] = useState<Language>(Language.ENGLISH);
  const [targetLang, setTargetLang] = useState<Language>(Language.TELUGU);
  const [transcript, setTranscript] = useState('');
  const [translation, setTranslation] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('');

  const toggleLang = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setTranscript('');
    setTranslation('');
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      mimeTypeRef.current = mediaRecorderRef.current.mimeType;
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorderRef.current.onstop = async () => {
        const type = mimeTypeRef.current || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type });
        handleAudioProcessing(audioBlob, type);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setTranscript('');
      setTranslation('');
    } catch (err) {
      console.error("Mic access denied", err);
      alert("Microphone access is required.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleAudioProcessing = async (blob: Blob, mimeType: string) => {
    setIsProcessing(true);
    try {
      const base64 = await blobToBase64(blob);
      const result = await processVoiceInput(base64, mimeType, sourceLang, targetLang);
      setTranscript(result.inputTranscript);
      setTranslation(result.translation);
      
      // Auto-play the result
      await handlePlayTranslation(result.translation);
    } catch (e) {
      console.error(e);
      setTranscript("Error processing audio.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlayTranslation = async (text: string) => {
    if (!text || isPlaying) return;
    setIsPlaying(true);
    try {
      const audio = await generateSpeech(text, targetLang);
      if (audio) await playPcmAudio(audio);
    } finally {
      setIsPlaying(false);
    }
  };

  return (
    <div className="flex flex-col h-full px-4 pt-6 pb-24 items-center">
      
      {/* Language Toggle */}
      <div className="flex items-center justify-center gap-4 mb-8">
        <div className={`px-4 py-2 rounded-full font-semibold transition-colors ${sourceLang === Language.ENGLISH ? 'bg-white text-dark shadow-sm' : 'text-gray-500'}`}>
          English
        </div>
        <button onClick={toggleLang} className="p-2 bg-light rounded-full text-primary hover:bg-blue-200 transition-colors">
          <ArrowRightLeft size={20} />
        </button>
        <div className={`px-4 py-2 rounded-full font-semibold transition-colors ${sourceLang === Language.TELUGU ? 'bg-white text-dark shadow-sm' : 'text-gray-500'}`}>
          Telugu
        </div>
      </div>

      {/* Main Visual Area */}
      <div className="w-full flex-grow flex flex-col justify-center items-center gap-6">
        
        {/* Transcript Area */}
        {(transcript || isProcessing) && (
          <div className="w-full bg-white rounded-2xl p-6 shadow-sm border-l-4 border-gray-300">
             <p className="text-xs font-bold text-gray-400 uppercase mb-2">You said ({sourceLang})</p>
             {isProcessing && !transcript ? (
               <div className="flex gap-2">
                 <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                 <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-100"></div>
                 <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-200"></div>
               </div>
             ) : (
               <p className="text-lg text-dark">{transcript}</p>
             )}
          </div>
        )}

        {/* Translation Area */}
        {translation && (
          <div className="w-full bg-primary rounded-2xl p-6 shadow-lg border-l-4 border-deep text-white relative overflow-hidden">
             <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none">
               <Volume2 size={100} />
             </div>
             <p className="text-xs font-bold text-blue-100 uppercase mb-2">Translation ({targetLang})</p>
             <p className="text-xl font-medium leading-relaxed">{translation}</p>
             
             <div className="flex gap-4 mt-6">
               <button 
                onClick={() => handlePlayTranslation(translation)}
                className="flex items-center gap-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
               >
                 {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                 {isPlaying ? 'Playing' : 'Listen'}
               </button>
             </div>
          </div>
        )}

        {/* Empty State */}
        {!transcript && !isProcessing && !isRecording && (
          <div className="text-center text-gray-400">
            <p>Tap the microphone to start speaking</p>
          </div>
        )}
      </div>

      {/* Record Button */}
      <div className="mt-auto mb-6">
        <button
          onClick={isRecording ? stopRecording : startRecording}
          className={`w-20 h-20 rounded-full flex items-center justify-center shadow-xl transition-all duration-300 ${
            isRecording 
              ? 'bg-white border-4 border-error text-error scale-110' 
              : 'bg-gradient-to-br from-primary to-accent text-white hover:scale-105'
          }`}
        >
          {isRecording ? (
            <div className="w-8 h-8 bg-error rounded-md animate-pulse" />
          ) : (
            <Mic size={32} />
          )}
        </button>
        <p className="text-center mt-4 text-sm font-medium text-gray-500">
          {isRecording ? 'Listening...' : 'Tap to Record'}
        </p>
      </div>
    </div>
  );
};
