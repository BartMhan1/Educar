import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    TextInput,
    Modal,
    Alert,
    Platform,
    KeyboardAvoidingView,
    ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../../context/AppContext';
import { processImageOCR } from '../../services/aiService';


type ModalType = 'create' | 'edit' | 'view' | 'scan' | 'voice' | null;

export default function NotesScreen() {
    const { notes, addNote, editNote, removeNote } = useApp();

    const [modalType, setModalType] = useState<ModalType>(null);
    const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [isRecording, setIsRecording] = useState(false);

    const filteredNotes = notes.filter(
        (n) =>
            n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            n.content.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const openCreateModal = () => {
        setTitle('');
        setContent('');
        setModalType('create');
    };

    const openEditModal = (noteId: string) => {
        const note = notes.find((n) => n.id === noteId);
        if (note) {
            setActiveNoteId(noteId);
            setTitle(note.title);
            setContent(note.content);
            setModalType('edit');
        }
    };

    const openViewModal = (noteId: string) => {
        const note = notes.find((n) => n.id === noteId);
        if (note) {
            setActiveNoteId(noteId);
            setTitle(note.title);
            setContent(note.content);
            setModalType('view');
        }
    };

    const handleSaveNote = async () => {
        if (!title.trim()) {
            Alert.alert('Title required', 'Please enter a title for your note.');
            return;
        }
        if (modalType === 'create') {
            await addNote(title, content, 'manual');
        } else if (modalType === 'edit' && activeNoteId) {
            await editNote(activeNoteId, { title, content });
        }
        closeModal();
    };

    const handleDeleteNote = (noteId: string) => {
        Alert.alert('Delete Note', 'Are you sure you want to delete this note?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: async () => {
                    await removeNote(noteId);
                    closeModal();
                },
            },
        ]);
    };

    const handleScanNote = async () => {
        setModalType('scan');
        const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
        if (!permissionResult.granted) {
            Alert.alert('Permission needed', 'Please grant camera access to scan notes.');
            setModalType(null);
            return;
        }

        const result = await ImagePicker.launchCameraAsync({
            quality: 0.8,
            allowsEditing: true,
        });

        if (!result.canceled && result.assets?.[0]) {
            setIsProcessing(true);
            try {
                const extractedText = await processImageOCR(result.assets[0].uri);
                setTitle('Scanned Note - ' + new Date().toLocaleDateString());
                setContent(extractedText);
                setModalType('create');
            } catch {
                Alert.alert('Error', 'Failed to process the image.');
                setModalType(null);
            } finally {
                setIsProcessing(false);
            }
        } else {
            setModalType(null);
        }
    };

    const handleVoiceNote = async () => {
        setModalType('voice');
        setIsRecording(true);

        // Simulate voice recording and transcription
        setTimeout(() => {
            setIsRecording(false);
            const transcribedText =
                'This is a simulated voice transcription. In production, this would use the device microphone with expo-av for recording and a speech-to-text API for accurate transcription.';
            setTitle('Voice Note - ' + new Date().toLocaleDateString());
            setContent(transcribedText);
            setModalType('create');
        }, 3000);
    };

    const closeModal = () => {
        setModalType(null);
        setActiveNoteId(null);
        setTitle('');
        setContent('');
    };

    const getSourceIcon = (source: string) => {
        switch (source) {
            case 'scan': return 'scan';
            case 'voice': return 'mic';
            case 'ai': return 'sparkles';
            default: return 'document-text';
        }
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);

        if (hours < 1) return 'Just now';
        if (hours < 24) return `${hours}h ago`;
        if (days < 7) return `${days}d ago`;
        return date.toLocaleDateString();
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>My Notes</Text>
                    <Text style={styles.headerSubtitle}>{notes.length} notes stored</Text>
                </View>
            </View>

            {/* Search Bar */}
            <View style={styles.searchContainer}>
                <View style={styles.searchBar}>
                    <Ionicons name="search-outline" size={20} color="#6B7280" />
                    <TextInput
                        style={styles.searchInput}
                        placeholder="Search notes..."
                        placeholderTextColor="#9CA3AF"
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                    />
                    {searchQuery ? (
                        <TouchableOpacity onPress={() => setSearchQuery('')}>
                            <Ionicons name="close-circle" size={20} color="#9CA3AF" />
                        </TouchableOpacity>
                    ) : null}
                </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.actionBtn} onPress={openCreateModal} activeOpacity={0.8}>
                    <View style={styles.actionBtnContent}>
                        <Ionicons name="add" size={20} color="#fff" />
                        <Text style={styles.actionBtnText}>Create Note</Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtnSecondary} onPress={handleScanNote} activeOpacity={0.7}>
                    <Ionicons name="scan-outline" size={18} color="#374151" />
                    <Text style={styles.actionBtnSecondaryText}>Scan</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtnSecondary} onPress={handleVoiceNote} activeOpacity={0.7}>
                    <Ionicons name="mic-outline" size={18} color="#374151" />
                    <Text style={styles.actionBtnSecondaryText}>Voice</Text>
                </TouchableOpacity>
            </View>

            {/* Notes List */}
            <ScrollView
                style={styles.notesList}
                contentContainerStyle={styles.notesListContent}
                showsVerticalScrollIndicator={false}
            >
                {filteredNotes.length === 0 ? (
                    <View style={styles.emptyState}>
                        <View style={styles.emptyIcon}>
                            <Ionicons name="document-text-outline" size={64} color="#E5E7EB" />
                        </View>
                        <Text style={styles.emptyTitle}>
                            {searchQuery ? 'No notes found' : 'No notes yet'}
                        </Text>
                        <Text style={styles.emptySubtitle}>
                            {searchQuery
                                ? 'Try a different search term'
                                : 'Start capturing your thoughts and lessons'}
                        </Text>
                    </View>
                ) : (
                    filteredNotes.map((note) => (
                        <TouchableOpacity
                            key={note.id}
                            style={styles.noteCard}
                            onPress={() => openViewModal(note.id)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.noteCardHeader}>
                                <View style={styles.noteCardLeft}>
                                    <View style={styles.noteSourceBadge}>
                                        <Ionicons
                                            name={getSourceIcon(note.source) as any}
                                            size={14}
                                            color="#000000"
                                        />
                                    </View>
                                    <Text style={styles.noteTitle} numberOfLines={1}>{note.title}</Text>
                                </View>
                                <Text style={styles.noteDate}>{formatDate(note.updatedAt)}</Text>
                            </View>
                            <Text style={styles.notePreview} numberOfLines={2}>
                                {note.content || 'No content'}
                            </Text>
                        </TouchableOpacity>
                    ))
                )}
            </ScrollView>

            {/* Create / Edit Modal */}
            <Modal
                visible={modalType === 'create' || modalType === 'edit'}
                animationType="slide"
                transparent={false}
                onRequestClose={closeModal}
            >
                <View style={styles.modalContainer}>
                    <KeyboardAvoidingView
                        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                        style={{ flex: 1 }}
                    >
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={closeModal} style={styles.modalCloseBtn}>
                                <Ionicons name="close" size={24} color="#000" />
                            </TouchableOpacity>
                            <Text style={styles.modalTitle}>
                                {modalType === 'create' ? 'New Note' : 'Edit Note'}
                            </Text>
                            <TouchableOpacity onPress={handleSaveNote} style={styles.modalSaveBtn}>
                                <Text style={styles.modalSaveText}>Save</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView style={styles.modalContent} keyboardShouldPersistTaps="handled">
                            <TextInput
                                style={styles.modalTitleInput}
                                placeholder="Note title"
                                placeholderTextColor="#9CA3AF"
                                value={title}
                                onChangeText={setTitle}
                                autoFocus={modalType === 'create'}
                            />
                            <TextInput
                                style={styles.modalContentInput}
                                placeholder="Start typing your notes here..."
                                placeholderTextColor="#9CA3AF"
                                value={content}
                                onChangeText={setContent}
                                multiline
                                textAlignVertical="top"
                            />
                        </ScrollView>
                    </KeyboardAvoidingView>
                </View>
            </Modal>

            {/* View Modal */}
            <Modal
                visible={modalType === 'view'}
                animationType="slide"
                transparent={false}
                onRequestClose={closeModal}
            >
                <View style={styles.modalContainer}>
                    <View style={styles.modalHeader}>
                        <TouchableOpacity onPress={closeModal} style={styles.modalBackBtn}>
                            <Ionicons name="chevron-back" size={24} color="#000" />
                        </TouchableOpacity>
                        <Text style={styles.modalTitle} numberOfLines={1}>
                            {title}
                        </Text>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                onPress={() => setModalType('edit')}
                                style={styles.modalActionIcon}
                            >
                                <Ionicons name="create-outline" size={22} color="#000" />
                            </TouchableOpacity>
                            <TouchableOpacity
                                onPress={() => activeNoteId && handleDeleteNote(activeNoteId)}
                                style={styles.modalActionIcon}
                            >
                                <Ionicons name="trash-outline" size={22} color="#EF4444" />
                            </TouchableOpacity>
                        </View>
                    </View>

                    <ScrollView style={styles.modalContent}>
                        <Text style={styles.viewContent}>{content || 'No content'}</Text>
                    </ScrollView>
                </View>
            </Modal>

            {/* Processing State Modals */}
            {modalType === 'scan' && isProcessing && (
                <View style={[StyleSheet.absoluteFill, styles.overlay]}>
                    <View style={styles.loadingCard}>
                        <ActivityIndicator size="large" color="#000000" />
                        <Text style={styles.loadingText}>Processing document...</Text>
                    </View>
                </View>
            )}

            {modalType === 'voice' && isRecording && (
                <View style={[StyleSheet.absoluteFill, styles.overlay]}>
                    <View style={styles.loadingCard}>
                        <View style={styles.recordingDot} />
                        <Text style={styles.loadingText}>Listening...</Text>
                        <TouchableOpacity style={styles.stopBtn} onPress={() => setIsRecording(false)}>
                            <Text style={styles.stopBtnText}>Stop Recording</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    header: {
        paddingTop: Platform.OS === 'ios' ? 60 : 48,
        paddingHorizontal: 20,
        paddingBottom: 12,
    },
    headerTitle: {
        fontSize: 32,
        fontWeight: '800',
        color: '#000000',
        letterSpacing: -1,
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#6B7280',
        marginTop: 4,
    },
    searchContainer: {
        paddingHorizontal: 20,
        paddingVertical: 12,
    },
    searchBar: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F3F4F6',
        borderRadius: 12,
        paddingHorizontal: 16,
        gap: 10,
    },
    searchInput: {
        flex: 1,
        height: 44,
        fontSize: 15,
        color: '#000000',
    },
    actionButtons: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        gap: 10,
        marginBottom: 20,
    },
    actionBtn: {
        flex: 1.5,
        borderRadius: 12,
        backgroundColor: '#000000',
        overflow: 'hidden',
    },
    actionBtnContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 14,
        gap: 8,
    },
    actionBtnText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#fff',
    },
    actionBtnSecondary: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        gap: 6,
        borderWidth: 1,
        borderColor: '#E5E7EB',
    },
    actionBtnSecondaryText: {
        fontSize: 13,
        fontWeight: '600',
        color: '#374151',
    },
    notesList: {
        flex: 1,
        paddingHorizontal: 20,
    },
    notesListContent: {
        paddingBottom: 40,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 80,
    },
    emptyIcon: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#F9FAFB',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 8,
    },
    emptySubtitle: {
        fontSize: 14,
        color: '#6B7280',
        textAlign: 'center',
    },
    noteCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 18,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: '#F3F4F6',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    noteCardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    noteCardLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        flex: 1,
    },
    noteSourceBadge: {
        width: 28,
        height: 28,
        borderRadius: 8,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    noteTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#111827',
        flex: 1,
    },
    noteDate: {
        fontSize: 12,
        color: '#9CA3AF',
    },
    notePreview: {
        fontSize: 14,
        color: '#4B5563',
        lineHeight: 20,
        marginLeft: 38,
    },
    modalContainer: {
        flex: 1,
        backgroundColor: '#FFFFFF',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: Platform.OS === 'ios' ? 60 : 48,
        paddingHorizontal: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    modalBackBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalCloseBtn: {
        padding: 8,
    },
    modalTitle: {
        flex: 1,
        fontSize: 18,
        fontWeight: '700',
        color: '#000',
        textAlign: 'center',
        marginHorizontal: 12,
    },
    modalSaveBtn: {
        backgroundColor: '#000000',
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
    },
    modalSaveText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#fff',
    },
    modalActions: {
        flexDirection: 'row',
        gap: 8,
    },
    modalActionIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#F3F4F6',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        flex: 1,
        padding: 20,
    },
    modalTitleInput: {
        fontSize: 24,
        fontWeight: '800',
        color: '#000',
        marginBottom: 20,
        paddingBottom: 16,
        borderBottomWidth: 1,
        borderBottomColor: '#F3F4F6',
    },
    modalContentInput: {
        fontSize: 16,
        color: '#374151',
        lineHeight: 26,
        minHeight: 400,
    },
    viewContent: {
        fontSize: 16,
        color: '#374151',
        lineHeight: 26,
    },
    overlay: {
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 24,
        padding: 40,
        alignItems: 'center',
        width: '80%',
        borderWidth: 1,
        borderColor: '#E5E7EB',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.1,
        shadowRadius: 20,
        elevation: 10,
    },
    loadingText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#000',
        marginTop: 20,
        textAlign: 'center',
    },
    recordingDot: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#EF4444',
    },
    stopBtn: {
        marginTop: 30,
        paddingHorizontal: 24,
        paddingVertical: 12,
        backgroundColor: '#000',
        borderRadius: 12,
    },
    stopBtnText: {
        color: '#fff',
        fontWeight: '700',
    },
});
