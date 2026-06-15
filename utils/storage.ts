import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
    USER_PROFILE: '@educar_user_profile',
    NOTES: '@educar_notes',
    ONBOARDING_COMPLETE: '@educar_onboarding_complete',
    SAVED_EXPLANATIONS: '@educar_saved_explanations',
    QUESTION_HISTORY: '@educar_question_history',
    CHAT_SESSIONS: '@educar_chat_sessions',
} as const;

export type UserProfile = {
    name: string;
    email: string;
    country: string;
    examBody: string;
    grade: string;
    subject: string;
    avatarUri?: string;
    theme?: 'light' | 'dark' | 'auto';
    brightness?: number;
    autoSpeech?: boolean;
};

export type Note = {
    id: string;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    tags: string[];
    source: 'manual' | 'scan' | 'voice' | 'ai';
};

export type SavedExplanation = {
    id: string;
    question: string;
    explanation: string;
    subject: string;
    savedAt: string;
};

export type ChatSession = {
    id: string;
    title: string;
    messages: any[]; // Using any[] to avoid circular dependency or complex types here, Dashboard will handle it
    timestamp: string;
    subject: string;
};

// --- User Profile ---
export const saveUserProfile = async (profile: UserProfile): Promise<void> => {
    await AsyncStorage.setItem(STORAGE_KEYS.USER_PROFILE, JSON.stringify(profile));
};

export const getUserProfile = async (): Promise<UserProfile | null> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.USER_PROFILE);
    return data ? JSON.parse(data) : null;
};

// --- Onboarding ---
export const setOnboardingComplete = async (): Promise<void> => {
    await AsyncStorage.setItem(STORAGE_KEYS.ONBOARDING_COMPLETE, 'true');
};

export const isOnboardingComplete = async (): Promise<boolean> => {
    const value = await AsyncStorage.getItem(STORAGE_KEYS.ONBOARDING_COMPLETE);
    return value === 'true';
};

// --- Notes ---
export const saveNotes = async (notes: Note[]): Promise<void> => {
    await AsyncStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
};

export const getNotes = async (): Promise<Note[]> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.NOTES);
    return data ? JSON.parse(data) : [];
};

export const addNote = async (note: Note): Promise<void> => {
    const notes = await getNotes();
    notes.unshift(note);
    await saveNotes(notes);
};

export const updateNote = async (id: string, updates: Partial<Note>): Promise<void> => {
    const notes = await getNotes();
    const idx = notes.findIndex((n) => n.id === id);
    if (idx !== -1) {
        notes[idx] = { ...notes[idx], ...updates, updatedAt: new Date().toISOString() };
        await saveNotes(notes);
    }
};

export const deleteNote = async (id: string): Promise<void> => {
    const notes = await getNotes();
    await saveNotes(notes.filter((n) => n.id !== id));
};

// --- Saved Explanations ---
export const saveExplanation = async (explanation: SavedExplanation): Promise<void> => {
    const saved = await getSavedExplanations();
    saved.unshift(explanation);
    await AsyncStorage.setItem(STORAGE_KEYS.SAVED_EXPLANATIONS, JSON.stringify(saved));
};

export const getSavedExplanations = async (): Promise<SavedExplanation[]> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SAVED_EXPLANATIONS);
    return data ? JSON.parse(data) : [];
};

// --- Question History ---
export const addToHistory = async (entry: { question: string; timestamp: string }): Promise<void> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.QUESTION_HISTORY);
    const history = data ? JSON.parse(data) : [];
    history.unshift(entry);
    if (history.length > 50) history.pop();
    await AsyncStorage.setItem(STORAGE_KEYS.QUESTION_HISTORY, JSON.stringify(history));
};

export const getHistory = async (): Promise<{ question: string; timestamp: string }[]> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.QUESTION_HISTORY);
    return data ? JSON.parse(data) : [];
};

// --- Chat Sessions ---
export const saveChatSession = async (session: ChatSession): Promise<void> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CHAT_SESSIONS);
    const sessions = data ? JSON.parse(data) : [];
    sessions.unshift(session);
    await AsyncStorage.setItem(STORAGE_KEYS.CHAT_SESSIONS, JSON.stringify(sessions));
};

export const getChatSessions = async (): Promise<ChatSession[]> => {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CHAT_SESSIONS);
    return data ? JSON.parse(data) : [];
};

// --- Utility ---
export const generateId = (): string => {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
};

export const clearAllData = async (): Promise<void> => {
    await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
};
