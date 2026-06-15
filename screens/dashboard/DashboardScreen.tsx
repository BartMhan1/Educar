import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    FlatList,
    Animated,
    ActivityIndicator,
    Platform,
    Alert,
    KeyboardAvoidingView,
    Image,
    SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { Audio } from 'expo-av';
import { useApp } from '../../context/AppContext';
import { sendChatMessage, ChatHistoryItem, ChatAIResponse, transcribeAudio } from '../../services/aiService';
import { saveExplanation, generateId, saveChatSession, ChatSession } from '../../utils/storage';
import { router } from 'expo-router';

// ─── Types ───────────────────────────────────────────────────────────────────

type PracticeQuestion = {
    question: string;
    options?: string[];
    answer: string;
};

type ChatMessage = {
    id: string;
    role: 'user' | 'assistant';
    content: string;          // User text or AI intro message
    structured?: ChatAIResponse;
    timestamp: Date;
    isLoading?: boolean;
};

// ─── Typing Dots ─────────────────────────────────────────────────────────────

function TypingIndicator() {
    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const bounce = (dot: Animated.Value, delay: number) =>
            Animated.loop(
                Animated.sequence([
                    Animated.delay(delay),
                    Animated.timing(dot, { toValue: -6, duration: 300, useNativeDriver: true }),
                    Animated.timing(dot, { toValue: 0, duration: 300, useNativeDriver: true }),
                    Animated.delay(600),
                ])
            );
        const a1 = bounce(dot1, 0);
        const a2 = bounce(dot2, 150);
        const a3 = bounce(dot3, 300);
        a1.start(); a2.start(); a3.start();
        return () => { a1.stop(); a2.stop(); a3.stop(); };
    }, []);

    return (
        <View style={styles.typingRow}>
            <Image source={require('../../assets/images/logo.png')} style={styles.aiAvatar} resizeMode="contain" />
            <View style={styles.typingBubble}>
                {[dot1, dot2, dot3].map((dot, i) => (
                    <Animated.View key={i} style={[styles.dot, { transform: [{ translateY: dot }] }]} />
                ))}
            </View>
        </View>
    );
}

// ─── Practice Question Component ─────────────────────────────────────────────

function PracticeQuestionCard({ pq, messageId, qIndex }: {
    pq: PracticeQuestion;
    messageId: string;
    qIndex: number;
}) {
    const [selected, setSelected] = useState<string | null>(null);
    const [revealed, setRevealed] = useState(false);

    const handleSelect = (opt: string) => {
        if (revealed) return;
        setSelected(opt);
        setRevealed(true);
    };

    const isCorrect = (opt: string) => opt === pq.answer;

    return (
        <View style={styles.pqCard}>
            <Text style={styles.pqQuestion}>Q{qIndex + 1}. {pq.question}</Text>
            {pq.options ? (
                <View style={styles.pqOptions}>
                    {pq.options.map((opt, oi) => {
                        const correct = isCorrect(opt);
                        const wrong = revealed && selected === opt && !correct;
                        return (
                            <TouchableOpacity
                                key={oi}
                                style={[
                                    styles.pqOption,
                                    revealed && correct && styles.pqCorrect,
                                    wrong && styles.pqWrong,
                                    !revealed && selected === opt && styles.pqSelected,
                                ]}
                                onPress={() => handleSelect(opt)}
                                activeOpacity={0.75}
                                disabled={revealed}
                            >
                                <Text style={[
                                    styles.pqOptionText,
                                    revealed && correct && styles.pqCorrectText,
                                    wrong && styles.pqWrongText,
                                ]}>
                                    {opt}
                                </Text>
                                {revealed && correct && (
                                    <Ionicons name="checkmark-circle" size={16} color="#059669" style={{ marginLeft: 6 }} />
                                )}
                                {wrong && (
                                    <Ionicons name="close-circle" size={16} color="#DC2626" style={{ marginLeft: 6 }} />
                                )}
                            </TouchableOpacity>
                        );
                    })}
                </View>
            ) : (
                <View style={styles.pqAnswerBox}>
                    <Text style={styles.pqAnswerLabel}>Model Answer:</Text>
                    <Text style={styles.pqAnswerText}>{pq.answer}</Text>
                </View>
            )}
        </View>
    );
}

// ─── Message Bubble ───────────────────────────────────────────────────────────

function MessageBubble({ message }: { message: ChatMessage }) {
    const { profile } = useApp();
    const [isSpeaking, setIsSpeaking] = useState(false);

    const handleSpeak = async () => {
        if (isSpeaking) {
            Speech.stop();
            setIsSpeaking(false);
            return;
        }

        const textToRead = message.structured?.explanation
            || message.content
            || (message.structured?.message ? message.structured.message : '');

        if (!textToRead) return;

        setIsSpeaking(true);
        Speech.speak(textToRead, {
            pitch: 0.8,
            rate: 0.9,
            onDone: () => setIsSpeaking(false),
            onError: () => setIsSpeaking(false),
        });
    };

    // Auto-trigger speech if it's an AI message
    useEffect(() => {
        if (message.role === 'assistant' && !message.isLoading && !isSpeaking) {
            handleSpeak();
        }
    }, [message.isLoading]);

    if (message.isLoading) return <TypingIndicator />;

    if (message.role === 'user') {
        return (
            <View style={styles.userRow}>
                <View style={styles.userBubble}>
                    <Text style={styles.userText}>{message.content}</Text>
                </View>
            </View>
        );
    }

    // ── AI message ────────────────────────────────────────────────────────────
    const s = message.structured;

    return (
        <View style={styles.aiRow}>
            <Image source={require('../../assets/images/logo.png')} style={styles.aiAvatar} resizeMode="contain" />
            <View style={styles.aiContent}>
                {/* Intro message with Speak Button */}
                <View style={styles.aiHeaderRow}>
                    {message.content ? <Text style={styles.aiText}>{message.content}</Text> : <View style={{ flex: 1 }} />}
                    <TouchableOpacity onPress={handleSpeak} style={styles.speakBtn}>
                        <Ionicons name={isSpeaking ? "stop-circle" : "volume-medium"} size={18} color="#6B7280" />
                    </TouchableOpacity>
                </View>

                {/* Explanation */}
                {s?.explanation ? (
                    <Text style={styles.aiExplanation}>{s.explanation}</Text>
                ) : null}

                {/* Steps */}
                {s?.steps && s.steps.length > 0 && (
                    <View style={styles.stepsBlock}>
                        <Text style={styles.blockLabel}>Step-by-step</Text>
                        {s.steps.map((step, i) => (
                            <View key={i} style={styles.stepRow}>
                                <View style={styles.stepNum}>
                                    <Text style={styles.stepNumText}>{i + 1}</Text>
                                </View>
                                <Text style={styles.stepText}>{step}</Text>
                            </View>
                        ))}
                    </View>
                )}

                {/* Diagram */}
                {s?.diagram ? (
                    <View style={styles.diagramBox}>
                        <Text style={styles.blockLabel}>Diagram</Text>
                        <Text style={styles.diagramText}>{s.diagram}</Text>
                    </View>
                ) : null}

                {/* Practice Questions */}
                {s?.practiceQuestions && s.practiceQuestions.length > 0 && (
                    <View style={styles.pqBlock}>
                        <Text style={styles.blockLabel}>Practice Questions</Text>
                        {s.practiceQuestions.map((pq, qi) => (
                            <PracticeQuestionCard
                                key={qi}
                                pq={pq}
                                messageId={message.id}
                                qIndex={qi}
                            />
                        ))}
                    </View>
                )}

                {/* Tips */}
                {s?.tips && s.tips.length > 0 && (
                    <View style={styles.tipsBlock}>
                        <Text style={styles.blockLabel}>Exam Tips</Text>
                        {s.tips.map((tip, i) => (
                            <View key={i} style={styles.tipRow}>
                                <Text style={styles.tipBullet}>•</Text>
                                <Text style={styles.tipText}>{tip}</Text>
                            </View>
                        ))}
                    </View>
                )}
            </View>
        </View>
    );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export default function DashboardScreen() {
    const { profile } = useApp();
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [recording, setRecording] = useState<Audio.Recording | null>(null);
    const flatListRef = useRef<FlatList>(null);

    const firstName = profile?.name?.split(' ')[0] || 'Student';

    const scrollToEnd = () => {
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    };

    const buildHistory = (msgs: ChatMessage[]): ChatHistoryItem[] => {
        return msgs
            .filter((m) => !m.isLoading)
            .map((m) => ({
                role: m.role as 'user' | 'assistant',
                content: m.role === 'assistant'
                    ? m.structured ? JSON.stringify(m.structured) : m.content
                    : m.content,
            }));
    };

    const toggleRecording = async () => {
        if (isRecording) {
            await stopRecording();
        } else {
            await startRecording();
        }
    };

    const startRecording = async () => {
        try {
            const { granted } = await Audio.requestPermissionsAsync();
            if (!granted) { Alert.alert('Permission needed', 'Allow microphone access to use voice-to-text.'); return; }

            await Audio.setAudioModeAsync({
                allowsRecordingIOS: true,
                playsInSilentModeIOS: true,
            });

            const { recording } = await Audio.Recording.createAsync(
                Audio.RecordingOptionsPresets.HIGH_QUALITY
            );
            setRecording(recording);
            setIsRecording(true);
        } catch (err) {
            console.error('Failed to start recording', err);
        }
    };

    const stopRecording = async () => {
        if (!recording) return;
        setIsRecording(false);
        try {
            await recording.stopAndUnloadAsync();
            const uri = recording.getURI();
            if (uri) {
                setIsLoading(true);
                const text = await transcribeAudio(uri);
                if (text) setInputText(text);
            }
        } catch (err) {
            console.error('Failed to stop recording', err);
        } finally {
            setRecording(null);
            setIsLoading(false);
        }
    };

    const handleSend = async () => {
        const text = inputText.trim();
        if (!text) return;
        if (!profile) return;
        if (isLoading) return;

        // Add user message
        const userMsg: ChatMessage = {
            id: generateId(),
            role: 'user',
            content: text,
            timestamp: new Date(),
        };

        // Add loading placeholder
        const loadingId = generateId();
        const loadingMsg: ChatMessage = {
            id: loadingId,
            role: 'assistant',
            content: '',
            timestamp: new Date(),
            isLoading: true,
        };

        setMessages((prev) => [...prev, userMsg, loadingMsg]);
        setInputText('');
        setIsLoading(true);
        scrollToEnd();

        try {
            // Build conversation history including the new user message
            const history = buildHistory([...messages, userMsg]);

            const aiResult = await sendChatMessage(
                [...history, { role: 'user', content: text }],
                profile
            );

            const aiMsg: ChatMessage = {
                id: loadingId,           // reuse the loading ID so we replace it
                role: 'assistant',
                content: aiResult.message || '',
                structured: aiResult,
                timestamp: new Date(),
                isLoading: false,
            };

            setMessages((prev) => prev.map((m) => m.id === loadingId ? aiMsg : m));
            scrollToEnd();
        } catch (err: any) {
            setMessages((prev) => prev.filter((m) => m.id !== loadingId));
            Alert.alert('Error', err.message || 'Something went wrong. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleSave = async (msg: ChatMessage) => {
        if (!msg.structured || !profile) return;
        await saveExplanation({
            id: generateId(),
            question: messages.find((m) => m.role === 'user')?.content || '',
            explanation: msg.structured.explanation || msg.content,
            subject: profile.subject,
            savedAt: new Date().toISOString(),
        });
        Alert.alert('Saved ✓', 'This explanation has been added to your library.');
    };

    const handleClearChat = () => {
        if (messages.length === 0) return;

        Alert.alert('New Chat', 'Save current conversation to history and start fresh?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'New Chat',
                onPress: async () => {
                    // Save to history before clearing
                    const title = messages.find(m => m.role === 'user')?.content.slice(0, 30) + '...' || 'Unnamed Chat';
                    const session: ChatSession = {
                        id: generateId(),
                        title,
                        messages,
                        timestamp: new Date().toISOString(),
                        subject: profile?.subject || 'General'
                    };
                    await saveChatSession(session);
                    setMessages([]);
                }
            },
        ]);
    };

    // ── Render ────────────────────────────────────────────────────────────────

    return (
        <SafeAreaView style={styles.root}>
            {/* ── Header ── */}
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Image source={require('../../assets/images/logo.png')} style={styles.headerLogo} resizeMode="contain" />
                    <View>
                        <Text style={styles.headerTitle}>Educar AI</Text>
                        <Text style={styles.headerSub}>{profile?.examBody} · {profile?.subject}</Text>
                    </View>
                </View>
                <View style={styles.headerRight}>
                    {messages.length > 0 && (
                        <TouchableOpacity onPress={handleClearChat} style={styles.newChatBtn} activeOpacity={0.7}>
                            <Ionicons name="add" size={20} color="#000" />
                            <Text style={styles.newChatText}>New</Text>
                        </TouchableOpacity>
                    )}
                    <TouchableOpacity
                        onPress={() => router.push('/profile')}
                        style={styles.profileBtn}
                        activeOpacity={0.7}
                    >
                        <View style={styles.profileAvatarMini}>
                            {profile?.avatarUri ? (
                                <Image source={{ uri: profile.avatarUri }} style={styles.profileAvatarImageMini} />
                            ) : (
                                <Text style={styles.profileAvatarTextMini}>
                                    {profile?.name?.charAt(0).toUpperCase() || 'S'}
                                </Text>
                            )}
                        </View>
                    </TouchableOpacity>
                </View>
            </View>

            {/* ── Chat Area ── */}
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
                {messages.length === 0 ? (
                    /* ── Empty State ── */
                    <View style={styles.emptyState}>
                        <Image source={require('../../assets/images/logo.png')} style={styles.emptyLogo} resizeMode="contain" />
                        <Text style={styles.emptyTitle}>Hi, {firstName} 👋</Text>
                        <Text style={styles.emptySubtitle}>
                            Ask any {profile?.subject} question and I'll explain it{'\n'}
                            step-by-step with {profile?.examBody} practice questions.
                        </Text>
                        <View style={styles.emptySuggestions}>
                            {[
                                `Explain ${profile?.subject === 'Mathematics' ? 'quadratic equations' : 'osmosis'} for ${profile?.examBody}`,
                                `What are the key topics in ${profile?.subject} I should revise?`,
                                `Give me a short ${profile?.subject} quiz`,
                            ].map((s, i) => (
                                <TouchableOpacity key={i} style={styles.suggestionPill} onPress={() => setInputText(s)} activeOpacity={0.7}>
                                    <Text style={styles.suggestionText}>{s}</Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    </View>
                ) : (
                    <FlatList
                        ref={flatListRef}
                        data={messages}
                        keyExtractor={(m) => m.id}
                        contentContainerStyle={styles.listContent}
                        renderItem={({ item }) => (
                            <View>
                                <MessageBubble message={item} />
                                {/* Save button for AI messages (not loading) */}
                                {item.role === 'assistant' && !item.isLoading && item.structured?.explanation && (
                                    <TouchableOpacity
                                        style={styles.saveBtn}
                                        onPress={() => handleSave(item)}
                                        activeOpacity={0.7}
                                    >
                                        <Ionicons name="bookmark-outline" size={14} color="#9CA3AF" />
                                        <Text style={styles.saveBtnText}>Save explanation</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        )}
                        showsVerticalScrollIndicator={false}
                        onContentSizeChange={scrollToEnd}
                    />
                )}

                {/* ── Input Bar ── */}
                <View style={styles.inputBar}>
                    <View style={styles.inputRow}>
                        <TouchableOpacity
                            onPress={toggleRecording}
                            style={[styles.iconBtn, isRecording && styles.micBtnActive]}
                            activeOpacity={0.7}
                        >
                            <Ionicons name={isRecording ? "stop-circle" : "mic-outline"} size={22} color={isRecording ? "#EF4444" : "#6B7280"} />
                        </TouchableOpacity>
                        <TextInput
                            style={styles.textInput}
                            placeholder={`Ask about ${profile?.subject || 'a topic'}…`}
                            placeholderTextColor="#9CA3AF"
                            value={inputText}
                            onChangeText={setInputText}
                            multiline
                            maxLength={2000}
                            returnKeyType="default"
                        />
                        <TouchableOpacity
                            onPress={handleSend}
                            style={[styles.sendBtn, inputText.trim() && styles.sendBtnActive]}
                            disabled={!inputText.trim() || isLoading}
                            activeOpacity={0.8}
                        >
                            {isLoading
                                ? <ActivityIndicator size="small" color="#fff" />
                                : <Ionicons name="arrow-up" size={20} color="#fff" />
                            }
                        </TouchableOpacity>
                    </View>
                    {isRecording && <Text style={styles.recordingText}>Listening... Tap to stop.</Text>}
                    <Text style={styles.disclaimer}>Tap mic to speak. Powered by AI precision.</Text>
                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
    root: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },

    // Header
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingTop: Platform.OS === 'android' ? 48 : 8,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    headerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    headerLogo: {
        width: 36,
        height: 36,
    },
    headerTitle: {
        fontSize: 17,
        fontWeight: '800',
        color: '#000000',
        letterSpacing: -0.3,
    },
    headerSub: {
        fontSize: 11,
        color: '#6B7280',
        fontWeight: '500',
        marginTop: 1,
    },
    newChatBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    newChatText: {
        fontSize: 13,
        fontWeight: '700',
        color: '#000',
    },
    headerRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    profileBtn: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: '#000',
        justifyContent: 'center',
        alignItems: 'center',
    },
    profileAvatarMini: {
        width: '100%',
        height: '100%',
        borderRadius: 17,
        justifyContent: 'center',
        alignItems: 'center',
        overflow: 'hidden',
    },
    profileAvatarImageMini: {
        width: '100%',
        height: '100%',
    },
    profileAvatarTextMini: {
        color: '#FFF',
        fontSize: 14,
        fontWeight: '800',
    },

    // Empty state
    emptyState: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 32,
        paddingBottom: 80,
    },
    emptyLogo: {
        width: 80,
        height: 80,
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 26,
        fontWeight: '800',
        color: '#000000',
        letterSpacing: -0.5,
        marginBottom: 10,
    },
    emptySubtitle: {
        fontSize: 15,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 32,
    },
    emptySuggestions: {
        width: '100%',
        gap: 10,
    },
    suggestionPill: {
        backgroundColor: '#F9FAFB',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        borderRadius: 12,
        paddingHorizontal: 16,
        paddingVertical: 12,
    },
    suggestionText: {
        fontSize: 13,
        color: '#374151',
        lineHeight: 18,
    },

    // List
    listContent: {
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 8,
        gap: 8,
    },

    // Typing indicator
    typingRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 10,
        marginVertical: 6,
    },
    typingBubble: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#F3F4F6',
        borderRadius: 18,
        paddingHorizontal: 16,
        paddingVertical: 14,
    },
    dot: {
        width: 7,
        height: 7,
        borderRadius: 4,
        backgroundColor: '#9CA3AF',
    },

    // User bubble
    userRow: {
        alignItems: 'flex-end',
        marginVertical: 4,
    },
    userBubble: {
        backgroundColor: '#1A1A1A',
        borderRadius: 20,
        borderBottomRightRadius: 4,
        paddingHorizontal: 16,
        paddingVertical: 11,
        maxWidth: '82%',
    },
    userText: {
        fontSize: 15,
        color: '#FFFFFF',
        lineHeight: 22,
    },
    imageAttachmentBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 6,
    },
    imageAttachmentText: {
        fontSize: 12,
        color: '#9CA3AF',
    },

    // AI message
    aiRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        marginVertical: 4,
    },
    aiAvatar: {
        width: 28,
        height: 28,
        marginTop: 4,
    },
    aiHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingRight: 4,
    },
    speakBtn: {
        padding: 6,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
    },
    aiContent: {
        flex: 1,
        gap: 10,
    },
    aiText: {
        fontSize: 15,
        color: '#111827',
        lineHeight: 23,
        fontWeight: '500',
    },
    aiExplanation: {
        fontSize: 14,
        color: '#374151',
        lineHeight: 22,
    },

    // Save button
    saveBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        marginLeft: 38,
        marginTop: 4,
        marginBottom: 8,
    },
    saveBtnText: {
        fontSize: 12,
        color: '#9CA3AF',
        fontWeight: '500',
    },

    // Block sections within AI message
    blockLabel: {
        fontSize: 12,
        fontWeight: '700',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        letterSpacing: 0.8,
        marginBottom: 8,
    },
    stepsBlock: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 14,
        gap: 10,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    stepRow: {
        flexDirection: 'row',
        gap: 10,
        alignItems: 'flex-start',
    },
    stepNum: {
        width: 22,
        height: 22,
        borderRadius: 5,
        backgroundColor: '#000000',
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 1,
    },
    stepNumText: {
        fontSize: 12,
        fontWeight: '700',
        color: '#FFFFFF',
    },
    stepText: {
        flex: 1,
        fontSize: 14,
        color: '#374151',
        lineHeight: 21,
    },

    diagramBox: {
        backgroundColor: '#F9FAFB',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#F3F4F6',
    },
    diagramText: {
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
        fontSize: 12,
        color: '#374151',
        lineHeight: 18,
    },

    // Practice questions
    pqBlock: {
        gap: 10,
    },
    pqCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: 14,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        gap: 8,
    },
    pqQuestion: {
        fontSize: 14,
        fontWeight: '600',
        color: '#111827',
        lineHeight: 20,
    },
    pqOptions: {
        gap: 6,
    },
    pqOption: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 12,
        paddingVertical: 9,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#E5E7EB',
        backgroundColor: '#FAFAFA',
    },
    pqSelected: {
        borderColor: '#000000',
        backgroundColor: '#F3F4F6',
    },
    pqCorrect: {
        borderColor: '#059669',
        backgroundColor: '#ECFDF5',
    },
    pqWrong: {
        borderColor: '#DC2626',
        backgroundColor: '#FEF2F2',
    },
    pqOptionText: {
        fontSize: 13,
        color: '#374151',
        flex: 1,
    },
    pqCorrectText: {
        color: '#065F46',
        fontWeight: '600',
    },
    pqWrongText: {
        color: '#991B1B',
    },
    pqAnswerBox: {
        backgroundColor: '#F9FAFB',
        borderRadius: 8,
        padding: 10,
    },
    pqAnswerLabel: {
        fontSize: 11,
        fontWeight: '700',
        color: '#9CA3AF',
        textTransform: 'uppercase',
        marginBottom: 4,
    },
    pqAnswerText: {
        fontSize: 13,
        color: '#374151',
        lineHeight: 20,
    },

    // Tips
    tipsBlock: {
        gap: 4,
    },
    tipRow: {
        flexDirection: 'row',
        gap: 8,
    },
    tipBullet: {
        fontSize: 14,
        color: '#9CA3AF',
        marginTop: 1,
    },
    tipText: {
        flex: 1,
        fontSize: 13,
        color: '#4B5563',
        fontStyle: 'italic',
        lineHeight: 20,
    },

    // Input Bar
    inputBar: {
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: Platform.OS === 'ios' ? 28 : 16,
        borderTopWidth: 1,
        borderTopColor: '#F3F4F6',
        backgroundColor: '#FFFFFF',
    },
    recordingText: {
        fontSize: 12,
        color: '#EF4444',
        textAlign: 'center',
        marginTop: 6,
        fontWeight: '700',
    },
    micBtnActive: {
        backgroundColor: '#FEF2F2',
        borderRadius: 20,
    },
    imagePreviewRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginBottom: 8,
        paddingHorizontal: 4,
    },
    imagePreviewText: {
        flex: 1,
        fontSize: 13,
        color: '#10B981',
        fontWeight: '500',
    },
    inputRow: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 8,
        borderWidth: 1.5,
        borderColor: '#E5E7EB',
        borderRadius: 24,
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#FFFFFF',
    },
    iconBtn: {
        padding: 4,
        marginBottom: 2,
    },
    textInput: {
        flex: 1,
        fontSize: 15,
        color: '#000000',
        maxHeight: 120,
        paddingTop: 6,
        paddingBottom: 6,
        lineHeight: 22,
    },
    sendBtn: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#D1D5DB',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 2,
    },
    sendBtnActive: {
        backgroundColor: '#000000',
    },
    disclaimer: {
        fontSize: 11,
        color: '#9CA3AF',
        textAlign: 'center',
        marginTop: 8,
    },
});
