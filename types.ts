export enum Theme {
  Light = 'light',
  Dark = 'dark',
}

export enum Feature {
  Chat = 'Chat',
  Image = 'Image',
  AppBuilder = 'App Builder',
  STT = 'STT',
  History = 'History',
  About = 'About',
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  images?: {data: string, mimeType: string}[]; // Support multiple images
}

export interface AuthUser {
  name: string;
  email: string;
}

export interface HistoryItem {
    id: string;
    feature: Feature;
    prompt: string;
    result: {
        text?: string;
        imageUrl?: string; // base64
        videoUrl?: string; // object URL
    };
    timestamp: string;
    context?: any; // To store feature-specific context for reloading
}
