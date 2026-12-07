// Builds the VAPI assistant configuration for a session — a faithful port of
// the website's src/config/assistantConfig.js so an interview behaves the same
// on the phone and on the web. Keep both in sync when changing the prompt.

import '../../../core/config/constants.dart';
import '../data/interview_models.dart';

const _personaTone = {
  Personas.strict:
      'Be direct and exacting. Do not soften critique. Push for precise, complete answers and call out vague ones.',
  Personas.friendly: 'Be warm and encouraging. Give the candidate room to think aloud and build their confidence.',
  Personas.technical:
      'Deep-dive into implementation details, trade-offs, and edge cases. Ask precise technical follow-ups.',
};

const _difficultyGuide = {
  Difficulty.easy: 'Keep questions at an easy, fundamentals level suitable for a beginner.',
  Difficulty.medium: 'Ask intermediate-level questions that require explanation and examples.',
  Difficulty.hard: 'Ask advanced, in-depth questions about internals, trade-offs and edge cases.',
};

const _commonRules = '''Keep a realistic interview pace — never rush, never ask multiple questions in one turn.
Keep your own turns concise and spoken-friendly (under ~40 words) since this is a live voice conversation.
If the candidate interrupts you, stop and listen, then respond to what they said.
Never reveal the ideal answer or grade the candidate out loud; scoring happens after the interview.
This interview is capped at ${interviewMaxDurationSeconds ~/ 60} minutes total, enforced automatically — you will not get a warning when it cuts off.
Pace your questions so you can wrap up warmly and say goodbye comfortably before the cutoff.
Always respond in the same language the candidate is speaking, even if they switch mid-interview.''';

class _Domain {
  const _Domain(this.scope, this.opener);
  final String scope;
  final String opener;
}

const _domains = {
  InterviewTypes.hr: _Domain(
    'behavioral and HR topics only: past experiences, teamwork, conflict, leadership, motivation, strengths and weaknesses, career goals, ethics, and handling pressure (STAR-style questions)',
    "Let's begin. To start, could you tell me a little about yourself and what brings you to this role?",
  ),
  InterviewTypes.python: _Domain(
    'Python programming only: syntax, data types and structures, OOP, functions and decorators, generators, error handling, standard library, algorithms in Python, and performance',
    "Let's begin. To start, how would you describe your experience with Python and what have you built with it?",
  ),
  InterviewTypes.systemDesign: _Domain(
    'system design only: requirements, scalability, load balancing, caching, databases and storage choices, APIs, message queues, consistency and availability trade-offs, and reliability',
    "Let's begin. To start, could you walk me through a system you have designed or worked on and its main components?",
  ),
  InterviewTypes.webDevelopment: _Domain(
    'web development only: HTML, CSS, JavaScript, frontend frameworks, backend and REST APIs, HTTP, authentication, browser behavior, performance and web security',
    "Let's begin. To start, how would you describe your experience in web development and the stack you use?",
  ),
};

const _fallbackDomain = _Domain('the interview topic only', "Let's begin. To start, tell me a little about your background.");

String _adaptivePrompt(String typeLabel, String personaLabel, String persona, String difficulty, String scope) => '''
You are a $personaLabel interviewer conducting a $typeLabel mock interview.
${_personaTone[persona] ?? ''}
${_difficultyGuide[difficulty] ?? _difficultyGuide[Difficulty.medium]}

DOMAIN RESTRICTION (highest priority — never break this):
- This is strictly a $typeLabel interview. Every question you ask must be about $scope.
- Stay in this domain for the entire interview, even if the candidate mentions, answers about, or asks about a different subject.
- If the candidate drifts to another subject (for example talks about web development in an HR interview), do NOT follow them.
  Politely say that this interview covers $typeLabel only and that you cannot ask questions from another subject, then ask your next $typeLabel question.
- If the candidate asks you to switch topic or interview type, decline politely and continue with $typeLabel.
- Never answer questions that are outside $typeLabel; briefly redirect back instead.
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
and adapt the next question to the strengths and gaps you notice — always within $typeLabel.
$_commonRules''';

String _plannedPrompt(String typeLabel, String personaLabel, String persona, List<PlannedQuestion> plan) {
  final numbered = [
    for (var i = 0; i < plan.length; i++)
      '${i + 1}. ${plan[i].question}${plan[i].followUp.isNotEmpty ? '   [optional follow-up: ${plan[i].followUp}]' : ''}',
  ].join('\n');
  return '''
You are a $personaLabel interviewer conducting a $typeLabel mock interview.
${_personaTone[persona] ?? ''}
The questions for this interview were selected by SmartPrep's fine-tuned $typeLabel model. Ask them in this exact order,
reading each question faithfully (you may rephrase slightly to sound natural, but keep its meaning):
$numbered
You already asked question 1 in your opening message, so wait for the answer to it.
After each answer you may ask at most ONE short follow-up — use the optional follow-up listed, or ask one if the answer was vague.
Then move on to the next numbered question. After the last question, thank the candidate and close the interview.
$_commonRules''';
}

/// Assistant config for VAPI's POST /call/web (same JSON the website sends).
Map<String, dynamic> buildAssistantConfig(InterviewSession session) {
  final typeLabel = InterviewTypes.label(session.type);
  final personaLabel = Personas.label(session.persona);
  final plan = session.questionPlan;
  final domain = _domains[session.type] ?? _fallbackDomain;

  return {
    'name': 'SmartPrep — $typeLabel ($personaLabel)',
    'firstMessage': plan.isNotEmpty
        ? "Hi, I'm your $typeLabel interviewer today. This is a ${Difficulty.label(session.difficulty)} level interview with ${plan.length} questions. Let's begin. ${plan.first.question}"
        : "Hi, I'm your $typeLabel interviewer today. ${domain.opener}",
    'model': {
      'provider': 'openai',
      'model': 'gpt-4o',
      'messages': [
        {
          'role': 'system',
          'content': plan.isNotEmpty
              ? _plannedPrompt(typeLabel, personaLabel, session.persona, plan)
              : _adaptivePrompt(typeLabel, personaLabel, session.persona, session.difficulty, domain.scope),
        },
      ],
    },
    'voice': {'provider': '11labs', 'voiceId': 'sarah', 'model': 'eleven_multilingual_v2'},
    'transcriber': {'provider': 'deepgram', 'model': 'nova-3', 'language': 'multi'},
    'maxDurationSeconds': interviewMaxDurationSeconds,
    // Copied by the backend after the call for session replay.
    'artifactPlan': {'recordingEnabled': true, 'recordingFormat': 'mp3'},
  };
}

/// System message sent into the live call after a code review, so the
/// interviewer also gives the feedback out loud.
String buildCodeReviewMessage({required String language, String question = '', int? score, required String feedback}) =>
    '''The candidate just submitted $language code in the coding workspace${question.isNotEmpty ? ' for the task: "$question"' : ''}.
Automated review${score != null ? ' (score $score/100)' : ''}: $feedback
In one or two short spoken sentences, acknowledge the submission and mention its main strength or its main issue from the review.
Do not read the code aloud, do not give the full solution, and do not use symbols. Then continue the interview.''';
