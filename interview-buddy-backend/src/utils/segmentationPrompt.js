// Prompt + response schema for transcript segmentation (pure, no I/O).
// Gemini only ever returns turn NUMBERS; the text of every question/answer is
// rebuilt by code from the original transcript, so the model cannot reword it.

import { INTERVIEW_TYPES, INTERVIEW_TYPE_LABELS } from "../constants/index.js";

// What each open (non-planned) interview covers — helps tell a new question
// from chatter. Keep in sync with DOMAIN_SCOPE in the frontend assistantConfig.
const DOMAIN_SCOPE = {
  [INTERVIEW_TYPES.HR]:
    "behavioral topics: past experiences, teamwork, conflict, leadership, motivation, strengths and weaknesses, career goals, ethics, handling pressure",
  [INTERVIEW_TYPES.PYTHON]:
    "Python programming: syntax, data types and structures, OOP, functions and decorators, generators, error handling, standard library, algorithms, performance",
  [INTERVIEW_TYPES.SYSTEM_DESIGN]:
    "system design: requirements, scalability, load balancing, caching, storage choices, APIs, message queues, consistency/availability trade-offs, reliability",
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]:
    "web development: HTML, CSS, JavaScript, frontend frameworks, backend and REST APIs, HTTP, authentication, browser behavior, performance, web security",
  [INTERVIEW_TYPES.DATABASE]:
    "databases: SQL, data modeling, normalization, keys, indexing, transactions, concurrency, NoSQL",
};

const intArray = { type: "ARRAY", items: { type: "INTEGER" } };

/** Gemini responseSchema. `planned_question` only exists when a plan is given. */
export const buildSegmentationSchema = (hasPlan) => {
  const pairProps = {
    ...(hasPlan ? { planned_question: { type: "INTEGER" } } : {}),
    question_turns: intArray,
    follow_up_turns: intArray,
    answer_turns: intArray,
  };
  const pairKeys = Object.keys(pairProps);
  return {
    type: "OBJECT",
    properties: {
      pairs: {
        type: "ARRAY",
        items: { type: "OBJECT", properties: pairProps, required: pairKeys, propertyOrdering: pairKeys },
      },
      ignored_turns: intArray,
    },
    required: ["pairs", "ignored_turns"],
    propertyOrdering: ["pairs", "ignored_turns"],
  };
};

const CORE_RULES = `You are a transcript segmentation engine for SmartPrep mock interviews.
Your ONLY job is to assign every numbered turn of an interview transcript to a role, by turn number.

ABSOLUTE OUTPUT RULES (never break these):
1. Output ONLY a JSON object that matches the provided response schema. No prose, no markdown, no extra keys.
2. Refer to turns ONLY by their integer turn number. NEVER copy, quote, rewrite, translate, summarize or correct any transcript text.
3. Every turn number from 1 to TOTAL TURNS must appear EXACTLY ONCE in the whole output (inside one pair, or in ignored_turns). Never invent a turn number that does not exist.
4. Be deterministic: the same transcript must always produce exactly the same output.
5. List pairs in the order their questions were first asked, and list turn numbers in ascending order inside every array.

LABELING RULES:
- question_turns: INTERVIEWER turns that ask the interview question. If the interviewer repeats or rephrases the same question (for example after the candidate asks to repeat it), add that turn to the SAME pair's question_turns.
- follow_up_turns: INTERVIEWER turns that probe deeper into the same question (asking for an example, a clarification, an edge case or a related detail).
- answer_turns: CANDIDATE turns that respond to the question or to its follow-ups. Keep the whole turn even if part of it is off-topic, wrong or rambling — judging answer quality is NOT your job.
- ignored_turns: turns that belong to no question: greetings, introductions, "are you ready", goodbyes and closing remarks, small talk, "take your time", transitions such as "let's move on", topic redirections, the candidate asking to repeat or for time ("can you repeat that?", "one second"), and candidate questions to the interviewer.
- An INTERVIEWER turn that starts with a short acknowledgement and then asks a question ("Good. What is X?") is labeled by the question it asks.
- Only INTERVIEWER turns may be question_turns or follow_up_turns. Only CANDIDATE turns may be answer_turns.
- A pair's follow_up_turns and answer_turns must come after that pair's first question turn and before the next pair's first question turn.
- When unsure whether a CANDIDATE turn is an answer or chatter, put it in answer_turns. Never ignore a candidate turn that contains any attempt to answer.`;

const PLAN_RULES = `PLANNED-QUESTION MODE (this interview has a fixed question plan):
- The interviewer was instructed to ask the PLANNED QUESTIONS listed in the input, in order, each with at most one follow-up.
- A new pair starts ONLY when the interviewer asks one of the planned questions (wording may differ slightly). Set planned_question to its number (P1 -> 1, P2 -> 2, ...).
- Any other interviewer question — including the listed planned follow-up — is a follow_up_turn of the current planned question, never a new pair.
- Each planned_question number appears in at most one pair. Omit planned questions that were never asked.`;

const OPEN_RULES = `OPEN-INTERVIEW MODE (questions were chosen live by the interviewer):
- A new pair starts when the interviewer asks a NEW interview question within the interview scope (a new topic, scenario or problem), not a probe of the current one.
- The interviewer's opening turn usually contains a greeting AND the first question: label it as that first question's question_turn.`;

const oneLine = (text) => String(text ?? "").replace(/\s+/g, " ").trim();

/**
 * @param {{ type: string, turns: { role: "interviewer"|"candidate", text: string }[],
 *           plan?: { question: string, followUp?: string, topic?: string }[] }} input
 * @returns {{ system: string, prompt: string, schema: object }}
 */
export const buildSegmentationPrompt = ({ type, turns, plan = [] }) => {
  const hasPlan = plan.length > 0;
  const label = INTERVIEW_TYPE_LABELS[type] ?? type;

  const context = hasPlan
    ? [
        "PLANNED QUESTIONS (from the SmartPrep question bank):",
        ...plan.map(
          (q, i) =>
            `P${i + 1}: ${oneLine(q.question)}` +
            (q.followUp ? `\n    planned follow-up (belongs to P${i + 1}): ${oneLine(q.followUp)}` : ""),
        ),
      ]
    : [`INTERVIEW SCOPE: ${DOMAIN_SCOPE[type] ?? label}`];

  const prompt = [
    `INTERVIEW TYPE: ${label}`,
    ...context,
    "",
    `TOTAL TURNS: ${turns.length}`,
    "TRANSCRIPT:",
    ...turns.map((t, i) => `[${i + 1}] ${t.role === "interviewer" ? "INTERVIEWER" : "CANDIDATE"}: ${oneLine(t.text)}`),
  ].join("\n");

  return {
    system: `${CORE_RULES}\n\n${hasPlan ? PLAN_RULES : OPEN_RULES}`,
    prompt,
    schema: buildSegmentationSchema(hasPlan),
  };
};
