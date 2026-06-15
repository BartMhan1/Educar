import { UserProfile } from '../utils/storage';

/**
 * Educar AI Service — HuggingFace / DeepSeek-V3 (OpenAI-compatible)
 * Supports full multi-turn conversation for follow-up questions.
 */

const HF_API_KEY = 'YOUR_HUGGING_FACE_API_KEY';
const HF_BASE_URL = 'https://router.huggingface.co/v1';
const MODEL = 'deepseek-ai/DeepSeek-V3.2:cheapest';
const FALLBACK_MODEL = 'deepseek-ai/DeepSeek-V3';

export type ChatHistoryItem = {
    role: 'user' | 'assistant';
    content: string;
};

export type ChatAIResponse = {
    type: 'educational' | 'followup';
    message: string;          // Short intro / conversational reply
    explanation?: string;     // Full explanation (educational responses)
    steps?: string[];         // Step-by-step (educational)
    practiceQuestions?: {
        question: string;
        options?: string[];
        answer: string;
    }[];
    tips?: string[];
    diagram?: string;
};

// Keep old type for back-compat
export type AIResponse = ChatAIResponse;

type RawMessage = { role: 'system' | 'user' | 'assistant'; content: string };

/** Core fetch wrapper with timeout and fallback logic */
async function callAI(messages: RawMessage[], modelToUse = MODEL): Promise<string> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000); // 30s timeout

    try {
        const response = await fetch(`${HF_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${HF_API_KEY}`,
            },
            body: JSON.stringify({
                model: modelToUse,
                messages,
                max_tokens: 2048,
                temperature: 0.7,
            }),
            signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
            const err = await response.text();
            if (modelToUse === MODEL) {
                console.warn(`Primary model (${MODEL}) failed, trying fallback (${FALLBACK_MODEL})...`);
                return callAI(messages, FALLBACK_MODEL);
            }
            throw new Error(`AI Service Error (${response.status}): ${err}`);
        }

        const data = await response.json();
        return data.choices?.[0]?.message?.content ?? '';
    } catch (err: any) {
        clearTimeout(timeout);
        if (err.name === 'AbortError') {
            if (modelToUse === MODEL) {
                console.warn('Primary model timed out, attempting fallback...');
                return callAI(messages, FALLBACK_MODEL);
            }
            throw new Error('The AI response is taking too long. Please try a shorter question.');
        }
        throw err;
    }
}

/**
 * Primary function — send a chat message with full conversation history.
 * The AI sees the entire conversation so it can answer follow-up questions in context.
 */
export const sendChatMessage = async (
    history: ChatHistoryItem[],
    profile: UserProfile
): Promise<ChatAIResponse> => {
    const userTurnCount = history.filter((m) => m.role === 'user').length;
    const isFirstQuestion = userTurnCount === 1;

    const educationalSchema = `{
  "type": "educational",
  "message": "One-sentence intro",
  "explanation": "Detailed explanation (2–4 paragraphs, refer to ${profile.examBody} syllabus)",
  "steps": ["Step 1: ...", "Step 2: ...", "Step 3: ...", "Step 4: ..."],
  "practiceQuestions": [
    {
      "question": "${profile.examBody}-style question 1",
      "options": ["A. choice", "B. choice", "C. choice", "D. choice"],
      "answer": "A. choice"
    },
    {
      "question": "${profile.examBody}-style question 2",
      "options": ["A. choice", "B. choice", "C. choice", "D. choice"],
      "answer": "B. choice"
    }
  ],
  "tips": ["Tip 1 for ${profile.examBody}", "Tip 2"],
  "diagram": "ASCII diagram if relevant, or omit this field"
}`;

    const followupSchema = `{
  "type": "followup",
  "message": "Your conversational response. Can be detailed if the student asks for more explanation, or brief if confirming something. If they ask a new subject question, treat it like a new educational response but keep the 'followup' type.",
  "explanation": "Expanded explanation if needed, empty string otherwise",
  "steps": [],
  "practiceQuestions": [],
  "tips": []
}`;

    const systemPrompt = `You are Educar AI, a friendly and expert tutor specialised in the **${profile.examBody}** curriculum.
You are tutoring a **${profile.grade}** student studying **${profile.subject}** in **${profile.country || 'an international school'}**.

Your personality: warm, clear, encouraging. Always tailor answers specifically to the ${profile.examBody} syllabus and exam style.

IMPORTANT RULES:
- Respond ONLY with valid JSON. No markdown code fences, no extra text before or after the JSON.
- Never mention that you are a language model or AI system.
- If the student asks you to quiz them or asks a follow-up question, engage naturally.
- For follow-up questions, reference the previous conversation for context.
- **Practice Questions**: ONLY include practice questions if the student explicitly asks for a quiz, practice questions, or to be tested. By default, do not include them.

${isFirstQuestion
            ? `This is the student's FIRST question. Give a comprehensive educational response using this EXACT JSON schema:\n${educationalSchema}`
            : `This is a FOLLOW-UP in an ongoing conversation. Stay conversational but educational. Use this JSON schema:\n${followupSchema}`
        }`;

    const rawMessages: RawMessage[] = [
        { role: 'system', content: systemPrompt },
        ...history,
    ];

    try {
        console.log('Sending message to AI...', { turnCount: history.length, profile: profile.name });
        const raw = await callAI(rawMessages);
        console.log('AI Raw Response:', raw);

        // More robust JSON extraction
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            console.error('No JSON found in AI response:', raw);
            throw new Error('I received a non-JSON response from the AI. This might be a temporary model issue.');
        }

        let parsed;
        try {
            parsed = JSON.parse(jsonMatch[0]);
        } catch (parseErr) {
            console.error('JSON Parse Error:', parseErr, 'for text:', jsonMatch[0]);
            throw new Error('AI response was invalid JSON. Please try asking again.');
        }

        return {
            type: parsed.type || (isFirstQuestion ? 'educational' : 'followup'),
            message: parsed.message || 'Here is what I found:',
            explanation: parsed.explanation || undefined,
            steps: Array.isArray(parsed.steps) && parsed.steps.length ? parsed.steps : undefined,
            practiceQuestions: Array.isArray(parsed.practiceQuestions) && parsed.practiceQuestions.length
                ? parsed.practiceQuestions
                : undefined,
            tips: Array.isArray(parsed.tips) && parsed.tips.length ? parsed.tips : undefined,
            diagram: parsed.diagram || undefined,
        };
    } catch (err: any) {
        console.error('AI Service Detailed Error:', err);
        throw new Error(err.message || 'Could not understand the AI response. Please check your connection.');
    }
};

/**
 * Legacy alias — retained so ProfileScreen saving still works
 */
export const generateAIExplanation = async (
    question: string,
    profile: UserProfile
): Promise<ChatAIResponse> => {
    return sendChatMessage([{ role: 'user', content: question }], profile);
};

/**
 * Generate extra practice questions on a topic
 */
export const generateMoreQuestions = async (
    subject: string,
    examBody: string,
    topic: string
): Promise<{ question: string; options: string[]; answer: string }[]> => {
    const messages: RawMessage[] = [
        {
            role: 'system',
            content: `You are an expert ${examBody} examiner for ${subject}. Generate exam-style MCQs. Respond ONLY with a JSON array.`,
        },
        {
            role: 'user',
            content: `Generate 3 ${examBody}-style MCQs about: "${topic}". 
Each must have 4 options (A–D) and a correct answer.
Format: [{"question": "...", "options": ["A. ...", "B. ...", "C. ...", "D. ..."], "answer": "A. ..."}]`,
        },
    ];

    try {
        const raw = await callAI(messages);
        const jsonMatch = raw.match(/\[[\s\S]*\]/);
        if (!jsonMatch) throw new Error('No JSON array');
        return JSON.parse(jsonMatch[0]);
    } catch {
        throw new Error('Failed to generate questions.');
    }
};

/** 
 * Voice-to-Text: Transcribe audio using Whisper 
 */
export const transcribeAudio = async (audioUri: string): Promise<string> => {
    try {
        console.log('Fetching audio blob from:', audioUri);
        const response = await fetch(audioUri);
        const blob = await response.blob();

        console.log('Sending audio to Whisper API...', { blobSize: blob.size, type: blob.type });
        const hfResponse = await fetch(
            'https://api-inference.huggingface.co/models/openai/whisper-large-v3',
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${HF_API_KEY}`,
                },
                body: blob,
            }
        );

        if (!hfResponse.ok) {
            const err = await hfResponse.text();
            console.error('Whisper API Error:', err);
            throw new Error(`Transcription failed: ${err}`);
        }

        const data = await hfResponse.json();
        console.log('Transcription successful:', data.text);
        return data.text || '';
    } catch (err: any) {
        console.error('Transcription error details:', err);
        throw new Error('Could not transcribe your voice. Please check your internet and try again.');
    }
};

