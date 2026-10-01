// Single builder for the VAPI assistant config — keeps the interviewer
// system prompt in one place, driven by the session's type, persona,
// difficulty and (for subject-model types like Database) the question plan
// produced by the fine-tuned model service.
import { DIFFICULTY_LABELS, INTERVIEW_TYPE_LABELS, PERSONA_LABELS } from "@/config/constants"

// VAPI enforces this server-side via maxDurationSeconds — the call is cut off
// at exactly this point regardless of what the assistant or candidate is doing.
// Lower it (e.g. to 120) while testing to save VAPI credits.
export const INTERVIEW_MAX_DURATION_SECONDS = 600 // 10 minutes

const PERSONA_TONE = {
  strict:
    "Be direct and exacting. Do not soften critique. Push for precise, complete answers and call out vague ones.",
  friendly:
    "Be warm and encouraging. Give the candidate room to think aloud and build their confidence.",
  technical:
    "Deep-dive into implementation details, trade-offs, and edge cases. Ask precise technical follow-ups.",
}

const DIFFICULTY_GUIDE = {
  easy: "Keep questions at an easy, fundamentals level suitable for a beginner.",
  medium: "Ask intermediate-level questions that require explanation and examples.",
  hard: "Ask advanced, in-depth questions about internals, trade-offs and edge cases.",
}

const COMMON_RULES = `Keep a realistic interview pace — never rush, never ask multiple questions in one turn.
Keep your own turns concise and spoken-friendly (under ~40 words) since this is a live voice conversation.
If the candidate interrupts you, stop and listen, then respond to what they said.
Never reveal the ideal answer or grade the candidate out loud; scoring happens after the interview.
This interview is capped at ${INTERVIEW_MAX_DURATION_SECONDS / 60} minutes total, enforced automatically — you will not get a warning when it cuts off.
Pace your questions so you can wrap up warmly and say goodbye comfortably before the cutoff.
Always respond in the same language the candidate is speaking, even if they switch mid-interview.`

/** Adaptive, GPT-4o-driven interview (HR, Python, System Design, Web Development). */
const adaptivePrompt = (typeLabel, personaLabel, persona, difficulty) =>
  `You are a ${personaLabel} interviewer conducting a ${typeLabel} mock interview.
${PERSONA_TONE[persona]}
${DIFFICULTY_GUIDE[difficulty] ?? DIFFICULTY_GUIDE.medium}
Ask one question at a time. After each answer, ask a relevant follow-up based on what the candidate actually said,
and adapt the next question to the strengths and gaps you notice.
${COMMON_RULES}`

/** Subject-model interview: questions come from the fine-tuned DBMS model's plan. */
const plannedPrompt = (typeLabel, personaLabel, persona, plan) =>
  `You are a ${personaLabel} interviewer conducting a ${typeLabel} mock interview.
${PERSONA_TONE[persona]}
The questions for this interview were selected by SmartPrep's fine-tuned ${typeLabel} model. Ask them in this exact order,
reading each question faithfully (you may rephrase slightly to sound natural, but keep its meaning):
${plan.map((q, i) => `${i + 1}. ${q.question}${q.followUp ? `   [optional follow-up: ${q.followUp}]` : ""}`).join("\n")}
You already asked question 1 in your opening message, so wait for the answer to it.
After each answer you may ask at most ONE short follow-up — use the optional follow-up listed, or ask one if the answer was vague.
Then move on to the next numbered question. After the last question, thank the candidate and close the interview.
${COMMON_RULES}`

/**
 * @param {{ type: string, persona: string, difficulty?: string, questionPlan?: {question: string, followUp?: string}[] }} session
 */
export const buildAssistantConfig = (session) => {
  const { type, persona, difficulty = "medium", questionPlan = [] } = session
  const typeLabel = INTERVIEW_TYPE_LABELS[type]
  const personaLabel = PERSONA_LABELS[persona]
  const hasPlan = questionPlan.length > 0

  return {
    name: `SmartPrep — ${typeLabel} (${personaLabel})`,
    firstMessage: hasPlan
      ? `Hi, I'm your ${typeLabel} interviewer today. This is a ${DIFFICULTY_LABELS[difficulty] ?? ""} level interview with ${questionPlan.length} questions. Let's begin. ${questionPlan[0].question}`
      : `Hi, I'm your interviewer today. Let's get started — tell me a little about your background first.`,
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: hasPlan
            ? plannedPrompt(typeLabel, personaLabel, persona, questionPlan)
            : adaptivePrompt(typeLabel, personaLabel, persona, difficulty),
        },
      ],
    },
    voice: {
      provider: "11labs",
      voiceId: "sarah",
      model: "eleven_multilingual_v2",
    },
    transcriber: {
      provider: "deepgram",
      model: "nova-3",
      language: "multi",
    },
    maxDurationSeconds: INTERVIEW_MAX_DURATION_SECONDS,
  }
}
