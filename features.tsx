
import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import { ChatMessage, Feature, HistoryItem } from './types';
import * as API from './gemini';
import { GlassCard, LoadingSpinner, SttIcon } from './components';
import { HistoryContext } from './store';
// @ts-ignore
import { marked } from 'https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js';

// Base64 encode
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

const fileToBase64 = (file: File): Promise<{ data: string, mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            const mimeType = result.split(':')[1].split(';')[0];
            const base64Data = result.split(',')[1];
            resolve({ data: base64Data, mimeType });
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};


// ====== CHAT VIEW ======

export const ChatView: React.FC<{ historyContext?: any }> = ({ historyContext }) => {
    const { addHistoryItem } = useContext(HistoryContext);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [input, setInput] = useState('');
    const [images, setImages] = useState<{data: string, mimeType: string}[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(scrollToBottom, [messages]);
    
    useEffect(() => {
        if (historyContext?.messages) {
            setMessages(historyContext.messages);
        }
    }, [historyContext]);

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (files) {
           if (images.length + files.length > 30) {
                alert('You can upload a maximum of 30 images.');
                return;
            }
            // Fix: Added 'as File' type assertion because TypeScript was not correctly inferring the type from the FileList iterator.
            const newImagesPromises = Array.from(files).map(file => fileToBase64(file as File));
            const newImages = await Promise.all(newImagesPromises);
            setImages(prev => [...prev, ...newImages]);
        }
    };

    const handleSend = async () => {
        if (!input.trim() && images.length === 0) return;

        const userMessage: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, images: images };
        const updatedMessages = [...messages, userMessage];
        setMessages(updatedMessages);
        setInput('');
        setImages([]);
        setIsLoading(true);

        const lowerCaseInput = input.toLowerCase();
        if (lowerCaseInput.includes('who is your developer') || lowerCaseInput.includes('who created you') || lowerCaseInput.includes('who is your owner') || lowerCaseInput.includes('who is invented you')) {
            const replyText = "I am developed by G. Vikas, proudly 13 years old child.";
            const reply: ChatMessage = {
                id: (Date.now() + 1).toString(),
                role: 'model',
                text: replyText
            };
            const finalMessages = [...updatedMessages, reply];
            setMessages(finalMessages);
            setIsLoading(false);
            addHistoryItem({ feature: Feature.Chat, prompt: input, result: { text: reply.text }, context: { messages: finalMessages } });
            const audio = await API.getSpeech(reply.text, 'Kore');
            if (audio) API.playAudio(audio);
            return;
        }

        try {
            const response = await API.getChatResponse(updatedMessages);
            const modelMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: response.text };
            const finalMessages = [...updatedMessages, modelMessage];
            setMessages(finalMessages);
            addHistoryItem({ feature: Feature.Chat, prompt: input, result: { text: response.text }, context: { messages: finalMessages } });
            const audio = await API.getSpeech(response.text, 'Kore');
            if (audio) API.playAudio(audio);
        } catch (error) {
            console.error("Error fetching chat response:", error);
            const errorMessage: ChatMessage = { id: (Date.now() + 1).toString(), role: 'model', text: "Sorry, I encountered an error. Please try again." };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="h-full flex flex-col p-4">
            <div className="flex-grow overflow-y-auto mb-20 space-y-4">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-xs md:max-w-md lg:max-w-lg p-3 rounded-2xl ${msg.role === 'user' ? 'bg-purple-600 text-white rounded-br-none' : 'bg-mirova-card-light dark:bg-mirova-card-dark text-gray-800 dark:text-gray-200 rounded-bl-none'}`}>
                           {msg.images && msg.images.length > 0 && (
                               <div className={`grid gap-1 mb-2 ${msg.images.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                   {msg.images.map((img, index) => (
                                       <img key={index} src={`data:${img.mimeType};base64,${img.data}`} alt={`user upload ${index + 1}`} className="rounded-lg max-h-48 w-full object-cover" />
                                   ))}
                               </div>
                           )}
                           <div className="prose prose-sm dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: marked(msg.text) }} />
                        </div>
                    </div>
                ))}
                {isLoading && (
                    <div className="flex items-end gap-2 justify-start">
                        <div className="max-w-xs p-3 rounded-2xl bg-mirova-card-light dark:bg-mirova-card-dark text-gray-800 dark:text-gray-200 rounded-bl-none">
                            <div className="flex items-center space-x-2">
                                <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse"></div>
                                <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                            </div>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <div className="fixed bottom-24 left-1/2 -translate-x-1/2 w-[95%] max-w-lg z-10">
                 {images.length > 0 && (
                     <div className="mb-2 p-2 bg-mirova-card-light dark:bg-mirova-card-dark backdrop-blur-lg rounded-xl shadow-lg ring-1 ring-white/10">
                         <div className="flex gap-2 overflow-x-auto">
                            {images.map((img, index) => (
                                <div key={index} className="relative w-20 h-20 flex-shrink-0">
                                    <img src={`data:${img.mimeType};base64,${img.data}`} className="w-full h-full object-cover rounded-lg"/>
                                    <button onClick={() => setImages(prev => prev.filter((_, i) => i !== index))} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs shadow-md">X</button>
                                </div>
                            ))}
                         </div>
                     </div>
                 )}
                <div className="flex items-center bg-mirova-card-light dark:bg-mirova-card-dark backdrop-blur-lg rounded-full shadow-lg p-2 ring-1 ring-white/10">
                    <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept="image/*" className="hidden" multiple />
                    <button onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-600 dark:text-gray-300 hover:text-purple-500 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                    </button>
                    <input 
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Message MIROVA..."
                        className="flex-grow bg-transparent focus:outline-none px-4 text-gray-800 dark:text-gray-200"
                    />
                    <button onClick={handleSend} className="p-2 bg-purple-600 text-white rounded-full shadow-md hover:bg-purple-700 transition-colors disabled:opacity-50" disabled={isLoading}>
                         <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                    </button>
                </div>
            </div>
        </div>
    );
};

// ====== IMAGE VIEW ======

export const ImageView: React.FC<{ historyContext?: any }> = ({ historyContext }) => {
    const { addHistoryItem } = useContext(HistoryContext);
    const [prompt, setPrompt] = useState('');
    const [style, setStyle] = useState('Realistic');
    const [resolution, setResolution] = useState<'1:1' | '16:9' | '9:16' | '4:3' | '3:4'>('1:1');
    const [isLoading, setIsLoading] = useState(false);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [sourceImages, setSourceImages] = useState<{data: string, mimeType: string}[]>([]);
    const [error, setError] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

     useEffect(() => {
        if (historyContext) {
            setPrompt(historyContext.prompt || '');
            setStyle(historyContext.style || 'Realistic');
            setResolution(historyContext.resolution || '1:1');
            setSourceImages(historyContext.sourceImages || []);
            setGeneratedImage(historyContext.generatedImage || null);
        }
    }, [historyContext]);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (files) {
            if (sourceImages.length + files.length > 30) {
                alert('You can upload a maximum of 30 images.');
                return;
            }
            // Fix: Added 'as File' type assertion because TypeScript was not correctly inferring the type from the FileList iterator.
            const newImagesPromises = Array.from(files).map(file => fileToBase64(file as File));
            const newImages = await Promise.all(newImagesPromises);
            setSourceImages(prev => [...prev, ...newImages]);
        }
    };

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        setIsLoading(true);
        setGeneratedImage(null);
        setError('');
        try {
            let base64Image;
            if (sourceImages.length > 0) {
                base64Image = await API.editImage(prompt, sourceImages);
            } else {
                base64Image = await API.getImage(prompt, style, resolution);
            }
            setGeneratedImage(base64Image);
            addHistoryItem({
                feature: Feature.Image,
                prompt,
                result: { imageUrl: base64Image },
                context: { prompt, style, resolution, sourceImages, generatedImage: base64Image }
            });
        } catch (err) {
            console.error(err);
            setError('Failed to generate image. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const styles = ['Realistic', '3D', 'Anime', 'Digital Art', 'Cartoon'];
    const resolutions = { '1:1': 'Square (1:1)', '16:9': 'Landscape (16:9)', '9:16': 'Portrait (9:16)', '4:3': 'Standard (4:3)', '3:4': 'Tall (3:4)' };

    return (
        <div className="p-4 space-y-6">
            <GlassCard>
                <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">Image Generation</h2>
                <div className="space-y-4">
                    <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="A robot holding a red skateboard..." className="w-full p-2 bg-white/50 dark:bg-black/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all" rows={3}></textarea>
                    
                    {sourceImages.length > 0 ? (
                        <div>
                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 mb-2 p-2 bg-black/5 dark:bg-white/5 rounded-lg max-h-52 overflow-y-auto">
                                {sourceImages.map((img, index) => (
                                    <div key={index} className="relative">
                                        <img src={`data:${img.mimeType};base64,${img.data}`} className="w-full aspect-square object-cover rounded-lg"/>
                                        <button onClick={() => setSourceImages(prev => prev.filter((_, i) => i !== index))} className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold z-10 shadow-md">X</button>
                                    </div>
                                ))}
                            </div>
                             <button onClick={() => setSourceImages([])} className="w-full py-1.5 text-sm bg-red-500/90 text-white rounded-lg hover:bg-red-500 transition-colors">Clear All Images</button>
                        </div>
                    ) : (
                         <button onClick={() => fileInputRef.current?.click()} className="w-full py-2 border-2 border-dashed border-purple-400/50 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-purple-400/10 transition-colors">
                            Upload Image(s) to Edit (Optional)
                        </button>
                    )}
                     <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" multiple />

                    {sourceImages.length === 0 && (
                        <>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Style</label>
                                <select value={style} onChange={e => setStyle(e.target.value)} className="w-full p-2 bg-white/50 dark:bg-black/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500">
                                    {styles.map(s => <option key={s} value={s}>{s}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Aspect Ratio</label>
                                <select value={resolution} onChange={e => setResolution(e.target.value as any)} className="w-full p-2 bg-white/50 dark:bg-black/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500">
                                    {Object.entries(resolutions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </select>
                            </div>
                        </>
                    )}
                    <button onClick={handleGenerate} disabled={isLoading} className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-500 text-white font-bold rounded-lg shadow-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:cursor-not-allowed">
                        {isLoading ? 'Generating...' : (sourceImages.length > 0 ? 'Edit with Images' : 'Generate Image')}
                    </button>
                </div>
            </GlassCard>
            
            {isLoading && <LoadingSpinner />}
            {error && <p className="text-red-500 text-center">{error}</p>}
            
            {generatedImage && (
                <GlassCard>
                    <img src={`data:image/jpeg;base64,${generatedImage}`} alt={prompt} className="rounded-lg w-full" />
                    <a href={`data:image/jpeg;base64,${generatedImage}`} download="mirova-image.jpg" className="mt-4 w-full block text-center py-2 bg-green-500 text-white font-bold rounded-lg hover:bg-green-600 transition-colors">
                        Download Image
                    </a>
                </GlassCard>
            )}
        </div>
    );
};

// ====== APP BUILDER VIEW ======

export const AppBuilderView: React.FC<{ historyContext?: any }> = ({ historyContext }) => {
    const { addHistoryItem } = useContext(HistoryContext);
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [result, setResult] = useState('');
    
    useEffect(() => {
        if (historyContext) {
            setPrompt(historyContext.prompt || '');
            setResult(historyContext.result || '');
        }
    }, [historyContext]);

    const handleGenerate = async () => {
        if (!prompt.trim()) return;
        setIsLoading(true);
        setResult('');
        try {
            const idea = await API.getAppIdea(prompt);
            setResult(idea);
            addHistoryItem({
                feature: Feature.AppBuilder,
                prompt,
                result: { text: idea },
                context: { prompt, result: idea }
            });
        } catch(e) {
            console.error(e);
            setResult("An error occurred while generating the app idea.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="p-4 space-y-6">
            <GlassCard>
                <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">App Builder (Concept)</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Describe your app idea in natural language. MIROVA will generate a detailed prototype description.</p>
                <div className="space-y-4">
                    <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="A social media app for gardeners to share tips and photos of their plants..." className="w-full p-2 bg-white/50 dark:bg-black/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500" rows={4}></textarea>
                    <button onClick={handleGenerate} disabled={isLoading} className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-500 text-white font-bold rounded-lg shadow-lg hover:scale-105 transition-transform disabled:opacity-50">
                        {isLoading ? 'Generating...' : 'Generate Prototype'}
                    </button>
                </div>
            </GlassCard>
            
            {isLoading && <LoadingSpinner />}

            {result && (
                <GlassCard>
                    <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: marked(result) }}></div>
                </GlassCard>
            )}
        </div>
    );
};

// ====== STT VIEW ======
type SttStatus = 'idle' | 'recording' | 'processing' | 'transcribing';

export const SttView: React.FC<{ historyContext?: any }> = ({ historyContext }) => {
    const { addHistoryItem } = useContext(HistoryContext);
    const [status, setStatus] = useState<SttStatus>('idle');
    const [transcription, setTranscription] = useState('');
    const [error, setError] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [language, setLanguage] = useState('Telugu');
    const [copied, setCopied] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const audioChunksRef = useRef<Blob[]>([]);

    useEffect(() => {
        if (historyContext) {
            setTranscription(historyContext.transcription || '');
            setLanguage(historyContext.language || 'Telugu');
        }
    }, [historyContext]);

    const languages = ['Telugu', 'English', 'Hindi', 'Bengali', 'Marathi', 'Tamil', 'Urdu', 'Gujarati', 'Kannada', 'Malayalam', 'Punjabi'];

    const cleanup = () => {
        mediaRecorderRef.current = null;
        audioChunksRef.current = [];
        setSelectedFile(null);
        // Do not clear transcription on cleanup to allow copying
        setStatus('idle');
    };
    
    const handleCopy = () => {
        if (!transcription) return;
        navigator.clipboard.writeText(transcription).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const handleTranscriptionStream = async (audioChunks: { data: string; mimeType: string }[], prompt: string) => {
        setStatus('transcribing');
        setTranscription('');
        try {
            const stream = await API.transcribeAudioStream(audioChunks, language);
            let fullText = '';
            for await (const chunk of stream) {
                const text = chunk.text;
                fullText += text;
                setTranscription(fullText);
            }
            if (fullText) {
                const historyPrompt = `${prompt} (${language})`;
                addHistoryItem({
                    feature: Feature.STT,
                    prompt: historyPrompt,
                    result: { text: fullText },
                    context: { transcription: fullText, language, prompt: historyPrompt }
                });
            }
        } catch (err) {
            console.error("Transcription error:", err);
            setError("Failed to transcribe the audio. Please try again.");
        } finally {
            cleanup();
        }
    };
    
    const startRecording = async () => {
        if (status !== 'idle') return;
        setStatus('recording');
        setError('');
        setTranscription('');
        audioChunksRef.current = [];

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };
            mediaRecorderRef.current.start();
        } catch (err) {
            console.error("Microphone access error:", err);
            setError("Could not access microphone. Please grant permission.");
            setStatus('idle');
        }
    };

    const stopRecording = () => {
        if (status !== 'recording' || !mediaRecorderRef.current) return;

        mediaRecorderRef.current.onstop = async () => {
            const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
            const reader = new FileReader();
            reader.readAsDataURL(audioBlob);
            reader.onloadend = () => {
                const base64data = reader.result as string;
                const audio = {
                    data: base64data.split(',')[1],
                    mimeType: 'audio/webm',
                };
                handleTranscriptionStream([audio], 'Live Recording');
            };

            // Stop microphone tracks
            mediaRecorderRef.current?.stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorderRef.current.stop();
        setStatus('processing');
    };
    
    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && status === 'idle') {
            setSelectedFile(file);
            setError('');
            setTranscription('');
            handleTranscribeFile(file);
        }
    };

    const handleTranscribeFile = async (file: File) => {
        setStatus('processing');
        try {
            const audioCtx = new AudioContext();
            const arrayBuffer = await file.arrayBuffer();
            const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
            
            const offlineCtx = new OfflineAudioContext(
                audioBuffer.numberOfChannels,
                audioBuffer.length,
                audioBuffer.sampleRate
            );
            
            const source = offlineCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(offlineCtx.destination);
            source.start();

            const renderedBuffer = await offlineCtx.startRendering();
            
            const wavBlob = bufferToWave(renderedBuffer);

            const reader = new FileReader();
            reader.readAsDataURL(wavBlob);
            reader.onloadend = () => {
                const base64data = reader.result as string;
                const audio = {
                    data: base64data.split(',')[1],
                    mimeType: 'audio/wav',
                };
                handleTranscriptionStream([audio], `File: ${file.name}`);
            };
        } catch (err) {
             console.error("File processing error:", err);
             setError("Failed to process the audio file. It may be corrupted or in an unsupported format.");
             cleanup();
        }
    };

    // Helper to convert AudioBuffer to WAV Blob
    const bufferToWave = (abuffer: AudioBuffer): Blob => {
        const numOfChan = abuffer.numberOfChannels;
        const length = abuffer.length * numOfChan * 2 + 44;
        const buffer = new ArrayBuffer(length);
        const view = new DataView(buffer);
        const channels: Float32Array[] = [];
        let i, sample;
        let offset = 0;
        let pos = 0;
        
        for(i = 0; i < numOfChan; i++)
            channels.push(abuffer.getChannelData(i));
        
        // write WAVE header
        setUint32(0x46464952);                         // "RIFF"
        setUint32(length - 8);                         // file length - 8
        setUint32(0x45564157);                         // "WAVE"

        setUint32(0x20746d66);                         // "fmt " chunk
        setUint32(16);                                 // length = 16
        setUint16(1);                                  // PCM (uncompressed)
        setUint16(numOfChan);
        setUint32(abuffer.sampleRate);
        setUint32(abuffer.sampleRate * 2 * numOfChan); // avg. bytes/sec
        setUint16(numOfChan * 2);                      // block-align
        setUint16(16);                                 // 16-bit
        
        setUint32(0x61746164);                         // "data" - chunk
        setUint32(length - pos - 4);                   // chunk length
        
        // write interleaved data
        for(i = 0; i < abuffer.length; i++) {
            for(let ch = 0; ch < numOfChan; ch++) {
                sample = Math.max(-1, Math.min(1, channels[ch][i]));
                sample = (0.5 + sample < 0 ? sample * 32768 : sample * 32767) | 0;
                view.setInt16(pos, sample, true);
                pos += 2;
            }
        }
        
        return new Blob([view], { type: 'audio/wav' });

        function setUint16(data: number) {
            view.setUint16(pos, data, true);
            pos += 2;
        }

        function setUint32(data: number) {
            view.setUint32(pos, data, true);
            pos += 4;
        }
    }

    const getStatusText = () => {
        switch (status) {
            case 'recording': return 'Listening...';
            case 'processing': return `Processing: ${selectedFile?.name || 'Live Audio'}`;
            case 'transcribing': return 'Transcribing...';
            case 'idle':
            default:
                return 'Select a language, then record or upload';
        }
    }

    return (
        <div className="p-4 space-y-6">
            <GlassCard className="text-center">
                <h2 className="text-xl font-bold mb-4 text-gray-800 dark:text-gray-200">Speech to Text</h2>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">Select the language, then record your voice or upload an audio file for a complete transcription.</p>
                
                <div className="mb-6">
                    <label htmlFor="language-select" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Audio Language
                    </label>
                    <select
                        id="language-select"
                        value={language}
                        onChange={e => setLanguage(e.target.value)}
                        disabled={status !== 'idle'}
                        className="w-full max-w-xs mx-auto p-2 bg-white/50 dark:bg-black/20 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:opacity-50"
                    >
                        {languages.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                    </select>
                </div>

                <div className="flex justify-center items-center gap-4">
                    <button onClick={status === 'recording' ? stopRecording : startRecording} disabled={(status !== 'idle' && status !== 'recording') || !!selectedFile} className={`relative w-24 h-24 rounded-full transition-all duration-300 flex items-center justify-center mx-auto disabled:opacity-50 disabled:cursor-not-allowed ${status === 'recording' ? 'bg-red-500 shadow-neon-purple' : 'bg-purple-600 shadow-lg'}`}>
                        {status === 'recording' ? 
                            <div className="w-8 h-8 bg-white rounded-md"></div> : 
                            <SttIcon className="w-10 h-10 text-white" />
                        }
                        {status === 'recording' && <div className="absolute inset-0 rounded-full border-2 border-white animate-ping"></div>}
                    </button>
                    <div className="text-2xl text-gray-400 dark:text-gray-600">OR</div>
                     <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="audio/*,video/*" className="hidden" />
                     <button onClick={() => fileInputRef.current?.click()} disabled={status !== 'idle'} className="w-24 h-24 border-2 border-dashed border-purple-400/50 rounded-full flex flex-col items-center justify-center text-gray-600 dark:text-gray-300 hover:bg-purple-400/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                        <svg className="w-8 h-8 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"></path></svg>
                        <span className="text-xs">Upload File</span>
                    </button>
                </div>
                 <p className="mt-4 text-sm font-semibold h-5">{getStatusText()}</p>
            </GlassCard>

            {(status === 'processing' || status === 'transcribing') && (
                 <GlassCard>
                    <div className="flex flex-col items-center justify-center">
                        <LoadingSpinner />
                        <p className="mt-2 text-gray-600 dark:text-gray-300">{status === 'processing' ? 'Preparing audio for transcription...' : 'Transcribing...'}</p>
                    </div>
                </GlassCard>
            )}

            {error && <p className="text-red-500 text-center bg-red-500/10 p-2 rounded-lg">{error}</p>}
            
            {transcription && (
                <GlassCard>
                    <div className="flex justify-between items-center mb-2">
                        <h3 className="font-bold text-gray-800 dark:text-gray-200">Transcription:</h3>
                        <button
                            onClick={handleCopy}
                            className={`px-3 py-1 text-sm font-semibold rounded-md transition-colors ${
                                copied
                                    ? 'bg-green-500 text-white'
                                    : 'bg-purple-500 text-white hover:bg-purple-600'
                            }`}
                        >
                            {copied ? 'Copied!' : 'Copy'}
                        </button>
                    </div>
                    <div className="bg-black/5 dark:bg-white/5 p-3 rounded-lg">
                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap max-h-60 overflow-y-auto">
                            {transcription}
                        </p>
                    </div>
                </GlassCard>
            )}
        </div>
    );
};


// ====== HISTORY VIEW ======
export const HistoryView: React.FC<{ loadFromHistory?: (item: HistoryItem) => void }> = ({ loadFromHistory }) => {
    const { history, clearHistory } = useContext(HistoryContext);

    return (
        <div className="p-4 space-y-6">
            <GlassCard>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">History</h2>
                    {history.length > 0 && <button onClick={clearHistory} className="px-3 py-1 bg-red-500 text-white text-sm font-semibold rounded-md hover:bg-red-600 transition-colors">Clear All</button>}
                </div>
                {history.length === 0 ? (
                    <p className="text-center text-gray-600 dark:text-gray-400">Your history is empty. Start creating!</p>
                ) : (
                    <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-2">
                        {history.map(item => (
                            <div key={item.id} onClick={() => loadFromHistory?.(item)} className="p-4 bg-white/50 dark:bg-black/20 rounded-lg cursor-pointer hover:bg-white/70 dark:hover:bg-black/40 transition-colors duration-200">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="font-bold text-purple-600 dark:text-purple-400">{item.feature}</span>
                                    <span className="text-xs text-gray-500 dark:text-gray-400">{new Date(item.timestamp).toLocaleString()}</span>
                                </div>
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-2 truncate"><strong>Prompt:</strong> {item.prompt}</p>
                                {item.result.text && <p className="text-sm text-gray-800 dark:text-gray-200 bg-black/5 dark:bg-white/5 p-2 rounded-md max-h-24 overflow-y-auto">{item.result.text}</p>}
                                {item.result.imageUrl && <img src={`data:image/jpeg;base64,${item.result.imageUrl}`} alt={item.prompt} className="rounded-lg mt-2 max-h-48" />}
                                {item.result.videoUrl && <video src={item.result.videoUrl} controls className="rounded-lg mt-2 max-h-48"></video>}
                            </div>
                        ))}
                    </div>
                )}
            </GlassCard>
        </div>
    );
};

// ====== ABOUT VIEW ======
export const AboutView: React.FC = () => {
    return (
        <div className="p-4 space-y-6">
            <GlassCard>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-gray-800 dark:text-gray-200">About MIROVA</h2>
                </div>
                <div className="space-y-4 text-gray-700 dark:text-gray-300">
                    <p className="font-semibold text-lg">MIROVA is a 100% Free and Unlimited AI Assistant App.</p>
                    <p>You can use all its features — Chat, Image, Voice, and App Builder — without any API keys or limits.</p>
                    <p>Developed by G. Vikas, age 13.</p>
                    <p className="font-bold">MIROVA is for everyone, everywhere — totally free forever.</p>
                </div>
            </GlassCard>
        </div>
    );
};