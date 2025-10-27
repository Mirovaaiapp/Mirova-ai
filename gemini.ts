import { GoogleGenAI, GenerateContentResponse, Modality, Chat } from "@google/genai";
import { ChatMessage } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// ====== HELPERS ======

// ====== API FUNCTIONS ======

let chatInstance: Chat | null = null;

export const getChatResponse = async (messages: ChatMessage[]): Promise<GenerateContentResponse> => {
    if (!chatInstance) {
        chatInstance = ai.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: 'You are MIROVA, a smart, creative, and conversational AI assistant. Be helpful and friendly.',
            },
        });
    }

    const lastMessage = messages[messages.length - 1];
    if (lastMessage.images && lastMessage.images.length > 0) {
        // For multi-turn with images, we can't use chat.sendMessage directly.
        // This is a simplified approach. A more robust solution would manage history manually.
        const imageParts = lastMessage.images.map(img => ({
            inlineData: {
                mimeType: img.mimeType,
                data: img.data,
            },
        }));
        const textPart = { text: lastMessage.text };
        return await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [...imageParts, textPart] },
        });
    }

    return await chatInstance.sendMessage({ message: lastMessage.text });
};

export const getImage = async (prompt: string, style: string, aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4') => {
    const fullPrompt = `${prompt}, ${style} style, aspect ratio ${aspectRatio}`;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: fullPrompt,
          },
        ],
      },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    throw new Error("No image generated in response.");
};


export const editImage = async (prompt: string, images: {data: string, mimeType: string}[]) => {
    const imageParts = images.map(image => ({
        inlineData: {
            data: image.data,
            mimeType: image.mimeType,
        },
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          ...imageParts,
          {
            text: prompt,
          },
        ],
      },
      config: {
          responseModalities: [Modality.IMAGE],
      },
    });
    
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return part.inlineData.data;
      }
    }
    throw new Error("No image generated in response.");
}

export const getAppIdea = async (prompt: string) => {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Based on the user's idea: "${prompt}", generate a detailed app prototype description. Include features, UI/UX suggestions, and a potential tech stack. Format the response as Markdown.`,
    });
    return response.text;
};

export const getSpeech = async (text: string, voice: string) => {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Say this with a natural, friendly tone: ${text}` }] }],
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: voice },
                },
            },
        },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
};

// Fix: Corrected the return type to use GenerateContentResponse, as GenerateContentStreamResponse is not a valid export.
export const transcribeAudioStream = async (audioChunks: { data: string, mimeType: string }[], language: string): Promise<AsyncGenerator<GenerateContentResponse>> => {
    const audioParts = audioChunks.map(chunk => ({
        inlineData: {
            mimeType: chunk.mimeType,
            data: chunk.data,
        },
    }));

    const contents = {
        parts: [
            { text: `You are an expert multilingual transcription service. Transcribe the following audio recording. The primary language spoken in the audio is ${language}. Provide a precise and accurate transcription.` },
            ...audioParts,
        ],
    };

    const stream = await ai.models.generateContentStream({
        model: 'gemini-2.5-pro',
        contents,
    });

    return stream;
};


// ====== AUDIO UTILITIES ======

// Base64 decode
function decode(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

// Raw PCM to AudioBuffer
async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


let audioContext: AudioContext | null = null;
export const playAudio = async (base64Audio: string) => {
    if (!audioContext) {
        audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioContext,
        24000,
        1,
    );
    const source = audioContext.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContext.destination);
    source.start();
};
