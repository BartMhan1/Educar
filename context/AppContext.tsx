import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import {
    UserProfile,
    Note,
    getUserProfile,
    saveUserProfile,
    getNotes,
    addNote as addNoteStorage,
    updateNote as updateNoteStorage,
    deleteNote as deleteNoteStorage,
    isOnboardingComplete,
    setOnboardingComplete as setOnboardingCompleteStorage,
    generateId,
    clearAllData,
} from '../utils/storage';
import { supabase } from '../utils/supabase';
import { Session } from '@supabase/supabase-js';

type AppContextType = {
    // User
    profile: UserProfile | null;
    setProfile: (profile: UserProfile) => Promise<void>;

    // Onboarding
    onboardingDone: boolean;
    completeOnboarding: () => Promise<void>;

    // Notes
    notes: Note[];
    addNote: (title: string, content: string, source?: Note['source'], tags?: string[]) => Promise<void>;
    editNote: (id: string, updates: Partial<Note>) => Promise<void>;
    removeNote: (id: string) => Promise<void>;
    refreshNotes: () => Promise<void>;

    // Loading
    isLoading: boolean;

    // Supabase Auth
    session: Session | null;
    logout: () => Promise<void>;
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
    const [profile, setProfileState] = useState<UserProfile | null>(null);
    const [onboardingDone, setOnboardingDone] = useState(false);
    const [notes, setNotes] = useState<Note[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [session, setSession] = useState<Session | null>(null);

    // Load initial data
    useEffect(() => {
        loadData();

        supabase.auth.getSession().then(({ data: { session } }) => {
            setSession(session);
        });

        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
            setSession(session);
            if (session?.user) {
                // If we have a user but no local profile, try to load from metadata
                const localProfile = await getUserProfile();
                if (!localProfile) {
                    const meta = session.user.user_metadata;
                    if (meta?.subject) {
                        const newProfile = {
                            name: meta.full_name || 'Student',
                            email: session.user.email || '',
                            country: meta.country || '',
                            examBody: meta.exam_body || '',
                            grade: meta.grade || '',
                            subject: meta.subject || '',
                        };
                        await setProfile(newProfile);
                        setOnboardingDone(true);
                    }
                }
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const loadData = async () => {
        try {
            const [savedProfile, savedOnboarding, savedNotes] = await Promise.all([
                getUserProfile(),
                isOnboardingComplete(),
                getNotes(),
            ]);

            let finalProfile = savedProfile;

            // If local storage is empty but session exists, sync from Supabase
            if (!finalProfile) {
                const { data: { session } } = await supabase.auth.getSession();
                if (session?.user?.user_metadata?.subject) {
                    const meta = session.user.user_metadata;
                    finalProfile = {
                        name: meta.full_name || 'Student',
                        email: session.user.email || '',
                        country: meta.country || '',
                        examBody: meta.exam_body || '',
                        grade: meta.grade || '',
                        subject: meta.subject || '',
                    };
                    await saveUserProfile(finalProfile);
                }
            }

            if (finalProfile) setProfileState(finalProfile);
            setOnboardingDone(savedOnboarding || !!finalProfile);
            setNotes(savedNotes);
        } catch (error) {
            console.error('Error loading data:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const logout = async () => {
        await supabase.auth.signOut();
        await clearAllData();
        setProfileState(null);
        setOnboardingDone(false);
        setNotes([]);
        setSession(null);
    };

    const setProfile = async (newProfile: UserProfile) => {
        setProfileState(newProfile);
        await saveUserProfile(newProfile);
    };

    const completeOnboarding = async () => {
        setOnboardingDone(true);
        await setOnboardingCompleteStorage();
    };

    const addNote = async (
        title: string,
        content: string,
        source: Note['source'] = 'manual',
        tags: string[] = []
    ) => {
        const note: Note = {
            id: generateId(),
            title,
            content,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            tags,
            source,
        };
        await addNoteStorage(note);
        setNotes((prev) => [note, ...prev]);
    };

    const editNote = async (id: string, updates: Partial<Note>) => {
        await updateNoteStorage(id, updates);
        setNotes((prev) =>
            prev.map((n) =>
                n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
            )
        );
    };

    const removeNote = async (id: string) => {
        await deleteNoteStorage(id);
        setNotes((prev) => prev.filter((n) => n.id !== id));
    };

    const refreshNotes = async () => {
        const savedNotes = await getNotes();
        setNotes(savedNotes);
    };

    return (
        <AppContext.Provider
            value={{
                profile,
                setProfile,
                onboardingDone,
                completeOnboarding,
                notes,
                addNote,
                editNote,
                removeNote,
                refreshNotes,
                isLoading,
                session,
                logout,
            }}
        >
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useApp must be used within an AppProvider');
    }
    return context;
}
