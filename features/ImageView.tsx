import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, RotateCcw, Volume2 } from 'lucide-react';
import { blobToBase64, playPcmAudio } from '../services/audioUtils';
import { processImage, generateSpeech } from '../services/geminiService';
import { Language } from '../types';

export const ImageView: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [extracted, setExtracted] = useState('');
  const [translation, setTranslation] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const base64 = await blobToBase64(file);
      const url = URL.createObjectURL(file);
      setPreview(url);
      processSelectedImage(base64);
    }
  };

  const processSelectedImage = async (base64: string) => {
    setIsProcessing(true);
    setExtracted('');
    setTranslation('');
    try {
      const result = await processImage(base64);
      setExtracted(result.extractedText);
      setTranslation(result.translatedText);
    } catch (error) {
      alert("Failed to process image. Try a clearer one.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePlay = async () => {
    if (!translation || isPlaying) return;
    setIsPlaying(true);
    try {
      const audio = await generateSpeech(translation, Language.TELUGU);
      if (audio) await playPcmAudio(audio);
    } finally {
      setIsPlaying(false);
    }
  };

  const reset = () => {
    setPreview(null);
    setExtracted('');
    setTranslation('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="h-full overflow-y-auto pb-24 px-4 pt-4">
      <input 
        type="file" 
        accept="image/*" 
        className="hidden" 
        ref={fileInputRef}
        onChange={handleFileSelect}
      />

      {!preview ? (
        <div className="h-3/4 flex flex-col items-center justify-center gap-6">
          <div className="w-64 h-64 border-2 border-dashed border-primary/30 rounded-3xl flex flex-col items-center justify-center bg-blue-50/50">
            <div className="p-4 bg-white rounded-full shadow-sm mb-4">
              <Camera size={40} className="text-primary" />
            </div>
            <p className="text-gray-500 font-medium">Upload an image</p>
            <p className="text-xs text-gray-400 mt-2 text-center px-8">Supports English (Translation) & Telugu (Text-to-Speech)</p>
          </div>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="bg-primary text-white px-8 py-3 rounded-xl font-semibold shadow-lg shadow-blue-200 active:scale-95 transition-transform"
          >
            Select Image
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Image Preview */}
          <div className="relative rounded-2xl overflow-hidden shadow-md max-h-64 bg-dark">
            <img src={preview} alt="Upload" className="w-full h-full object-contain opacity-80" />
            <button 
              onClick={reset}
              className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full hover:bg-black/70 backdrop-blur-sm"
            >
              <RotateCcw size={16} />
            </button>
          </div>

          {/* Results */}
          {isProcessing ? (
             <div className="bg-white p-6 rounded-2xl shadow-sm text-center">
               <div className="inline-block w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mb-3"></div>
               <p className="text-dark font-medium">Analyzing Image...</p>
               <p className="text-xs text-gray-400 mt-1">Detecting Text & Language</p>
             </div>
          ) : (
            <>
              {/* Extracted Text */}
              {extracted && (
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="text-xs font-bold text-gray-400 uppercase mb-2 border-b pb-2">Detected Text</h3>
                  <p className="text-dark leading-relaxed text-sm">{extracted}</p>
                </div>
              )}

              {/* Translation/Result */}
              {translation && (
                <div className="bg-gradient-to-br from-primary to-deep p-5 rounded-2xl shadow-lg text-white">
                  <div className="flex justify-between items-start mb-3 border-b border-white/20 pb-2">
                    <h3 className="text-xs font-bold text-blue-100 uppercase">Telugu Output</h3>
                    <button 
                      onClick={handlePlay}
                      className={`p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors ${isPlaying ? 'animate-pulse text-accent bg-white' : ''}`}
                    >
                      <Volume2 size={20} />
                    </button>
                  </div>
                  <p className="text-lg font-medium leading-relaxed">{translation}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
