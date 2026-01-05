import { GoogleGenAI, Modality, Type } from "@google/genai";
import { Language, ImageResult } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Models
// Using gemini-3-flash-preview for text and multimodal tasks as per guidelines
const TEXT_MODEL = 'gemini-3-flash-preview';
const MULTIMODAL_MODEL = 'gemini-3-flash-preview';
const TTS_MODEL = 'gemini-2.5-flash-preview-tts';

export const translateText = async (text: string, from: Language, to: Language): Promise<string> => {
  const prompt = `Translate the following text from ${from} to ${to}. 
  Ensure the translation is natural, conversational, and culturally appropriate.
  If translating to Telugu, use commonly spoken Telugu, not overly Sanskritized.
  Only return the translated text.
  
  Text: "${text}"`;

  try {
    const response = await ai.models.generateContent({
      model: TEXT_MODEL,
      contents: prompt,
    });
    return response.text || "Translation failed.";
  } catch (error) {
    console.error("Translation error:", error);
    throw error;
  }
};

export const processImage = async (base64Image: string): Promise<ImageResult> => {
  const prompt = `
    1. Analyze the image and detect the text.
    2. Identify the language of the text.
    3. If the text is in English: Extract it as 'extractedText', and translate it to Telugu for 'translatedText'.
    4. If the text is in Telugu: Extract it as 'extractedText', and KEEP the same Telugu text as 'translatedText' (so it can be read out loud).
    
    Return the result as a JSON object with this schema:
    {
      "extractedText": "The detected text (English or Telugu)",
      "translatedText": "The Telugu text (Translation or Original)",
      "sourceLanguage": "English or Telugu"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: MULTIMODAL_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: base64Image } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extractedText: { type: Type.STRING },
            translatedText: { type: Type.STRING },
            sourceLanguage: { type: Type.STRING },
          },
          required: ["extractedText", "translatedText"]
        }
      }
    });

    const text = response.text || "{}";
    return JSON.parse(text) as ImageResult;
  } catch (error) {
    console.error("Image processing error:", error);
    throw error;
  }
};

export const generateSpeech = async (text: string, language: Language): Promise<string | null> => {
  // Config based on language
  const voiceName = language === Language.TELUGU ? 'Kore' : 'Puck'; // Kore (Fem) / Puck (Male) as generic placeholders
  
  // Adjusted prompt to handle mixed language content naturally
  const prompt = `Say the following text clearly. If it contains both English and Telugu, pronounce both naturally in their respective accents: "${text}"`;

  try {
    const response = await ai.models.generateContent({
      model: TTS_MODEL,
      contents: { parts: [{ text: prompt }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    });

    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  } catch (error) {
    console.error("TTS error:", error);
    return null;
  }
};

export const processVoiceInput = async (base64Audio: string, mimeType: string, sourceLang: Language, targetLang: Language): Promise<{ inputTranscript: string, translation: string }> => {
  const prompt = `
    1. Transcribe the audio which is spoken in ${sourceLang}.
    2. Translate the transcription to ${targetLang}.
    3. Return a JSON object: { "inputTranscript": "...", "translation": "..." }
  `;

  try {
    const response = await ai.models.generateContent({
      model: MULTIMODAL_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Audio } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            inputTranscript: { type: Type.STRING },
            translation: { type: Type.STRING }
          }
        }
      }
    });
    
    const text = response.text || "{}";
    return JSON.parse(text);
  } catch (error) {
    console.error("Voice processing error:", error);
    throw error;
  }
};

export const transcribeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
  const prompt = `Transcribe the audio exactly as spoken. Detect language automatically (English or Telugu). Return only the transcribed text.`;

  try {
    const response = await ai.models.generateContent({
      model: MULTIMODAL_MODEL,
      contents: {
        parts: [
          { inlineData: { mimeType: mimeType, data: base64Audio } },
          { text: prompt }
        ]
      }
    });
    return response.text || "";
  } catch (error) {
    console.error("Transcription error:", error);
    return "";
  }
};

export const chatWithAI = async (message: string, history: any[]): Promise<string> => {
  const systemInstruction = `You are a helpful bilingual assistant fluent in English and Telugu. 
  
  **Language Teaching Format:**
  - If the user asks to learn English (e.g., "teach me English", "English nerpinchu"), always provide vocabulary or phrases in this order: **Telugu Phrase - English Phrase**.
    Example: "నమస్కారం - Hello"
    (NOT: "Hello - నమస్కారం")
  - Use **bullet points** or **numbered lists** for each phrase so they appear on separate lines.
  - Keep explanations concise.

  **General Rules:**
  - Answer in the language the user speaks.
  - If asked to translate, provide clear translations.
  - Use **bold** for emphasis or headers.
  - Do NOT use markdown headers like ###. 
  - Keep responses clean, concise, and helpful.`;

  try {
    const chat = ai.chats.create({
      model: TEXT_MODEL,
      config: { systemInstruction },
      history: history
    });

    const result = await chat.sendMessage({ message });
    return result.text || "";
  } catch (error) {
    console.error("Chat error:", error);
    throw error;
  }
};
