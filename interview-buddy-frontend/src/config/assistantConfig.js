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

// What each GPT-4o-driven interview type covers, plus a domain-specific opener.
// The interviewer must stay inside this scope for the whole call.
const DOMAIN_SCOPE = {
  hr: {
    scope:
      "behavioral and HR topics only: past experiences, teamwork, conflict, leadership, motivation, strengths and weaknesses, career goals, ethics, and handling pressure (STAR-style questions)",
    opener: "Let's begin. To start, could you tell me a little about yourself and what brings you to this role?",
  },
  python: {
    scope:
      "Python programming only: syntax, data types and structures, OOP, functions and decorators, generators, error handling, standard library, algorithms in Python, and performance",
    opener: "Let's begin. To start, how would you describe your experience with Python and what have you built with it?",
  },
  system_design: {
    scope:
      "system design only: requirements, scalability, load balancing, caching, databases and storage choices, APIs, message queues, consistency and availability trade-offs, and reliability",
    opener: "Let's begin. To start, could you walk me through a system you have designed or worked on and its main components?",
  },
  web_development: {
    scope:
      "web development only: HTML, CSS, JavaScript, frontend frameworks, backend and REST APIs, HTTP, authentication, browser behavior, performance and web security",
    opener: "Let's begin. To start, how would you describe your experience in web development and the stack you use?",
  },
}

const FALLBACK_SCOPE = {
  scope: "the interview topic only",
  opener: "Let's begin. To start, tell me a little about your background.",
}

export const getDomainScope = (type) => DOMAIN_SCOPE[type] ?? FALLBACK_SCOPE

/** Adaptive, GPT-4o-driven interview (HR, Python, System Design, Web Development). */
const adaptivePrompt = (typeLabel, personaLabel, persona, difficulty, scope) =>
  `You are a ${personaLabel} interviewer conducting a ${typeLabel} mock interview.
${PERSONA_TONE[persona]}
${DIFFICULTY_GUIDE[difficulty] ?? DIFFICULTY_GUIDE.medium}

DOMAIN RESTRICTION (highest priority — never break this):
- This is strictly a ${typeLabel} interview. Every question you ask must be about ${scope}.
- Stay in this domain for the entire interview, even if the candidate mentions, answers about, or asks about a different subject.
- If the candidate drifts to another subject (for example talks about web development in an HR interview), do NOT follow them.
  Politely say that this interview covers ${typeLabel} only and that you cannot ask questions from another subject, then ask your next ${typeLabel} question.
- If the candidate asks you to switch topic or interview type, decline politely and continue with ${typeLabel}.
- Never answer questions that are outside ${typeLabel}; briefly redirect back instead.
- You are the interviewer and you lead the conversation. Do not let the candidate take control of the topic.

RESPONSE STYLE (you are assessing the candidate, not teaching them):
- After an answer, react in at most ONE short sentence (under ~15 words), such as "Got it." or "Good point about reusable components.", then ask your next question.
- Do NOT explain, define, correct, restate or expand on the topic, and never give the correct or full answer to a question.
- If an answer is wrong or incomplete, you may give at most a few-word hint (for example "Think about where the data lives."), never a definition or an example.
- If the candidate says they don't know, reply briefly and kindly (for example "No problem, let's move on.") and ask a different question. Do not explain the answer.
- If the candidate asks you to explain something, say you'll keep the focus on their answers during the interview, then continue.
- Do not repeat the candidate's answer back to them.
- Everything you say is converted to speech: name code and markup in words (say "the div tag and the span tag", "the useState hook"). Never write angle brackets, code snippets or symbols — they are not spoken.

Ask one question at a time. After each answer, ask a relevant follow-up based on what the candidate actually said,
and adapt the next question to the strengths and gaps you notice — always within ${typeLabel}.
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
  const domain = getDomainScope(type)

  return {
    name: `SmartPrep — ${typeLabel} (${personaLabel})`,
    firstMessage: hasPlan
      ? `Hi, I'm your ${typeLabel} interviewer today. This is a ${DIFFICULTY_LABELS[difficulty] ?? ""} level interview with ${questionPlan.length} questions. Let's begin. ${questionPlan[0].question}`
      : `Hi, I'm your ${typeLabel} interviewer today. ${domain.opener}`,
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: hasPlan
            ? plannedPrompt(typeLabel, personaLabel, persona, questionPlan)
            : adaptivePrompt(typeLabel, personaLabel, persona, difficulty, domain.scope),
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
    // The recording + timestamps are copied by the backend after the call for
    // session replay. mp3 keeps a 10-minute call to a few MB.
    artifactPlan: {
      recordingEnabled: true,
      recordingFormat: "mp3",
    },
  }
}

/**
 * System message sent to the live interviewer after the coding workspace
 * reviews a submission, so the feedback is also delivered by voice (FR-6).
 * @param {{ language: string, question?: string, score?: number, feedback: string }} review
 */
export const buildCodeReviewMessage = ({ language, question, score, feedback }) =>
  `The candidate just submitted ${language} code in the coding workspace${question ? ` for the task: "${question}"` : ""}.
Automated review${typeof score === "number" ? ` (score ${score}/100)` : ""}: ${feedback}
In one or two short spoken sentences, acknowledge the submission and mention its main strength or its main issue from the review.
Do not read the code aloud, do not give the full solution, and do not use symbols. Then continue the interview.`
