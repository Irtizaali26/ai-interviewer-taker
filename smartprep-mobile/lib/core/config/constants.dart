// Enums and labels shared across the app. Mirrors the website's
// src/config/constants.js and the backend's src/constants/index.js — keep the
// string values identical, they are what the API sends and expects.

class InterviewTypes {
  const InterviewTypes._();
  static const hr = 'hr';
  static const python = 'python';
  static const systemDesign = 'system_design';
  static const webDevelopment = 'web_development';
  static const database = 'database';

  static const all = [hr, python, systemDesign, webDevelopment, database];

  /// Types whose questions + grading come from the fine-tuned subject model.
  static const subjectModelTypes = [database];

  static const labels = {
    hr: 'HR / Behavioral',
    python: 'Python',
    systemDesign: 'System Design',
    webDevelopment: 'Web Development',
    database: 'Database (DBMS)',
  };

  static const descriptions = {
    hr: 'Behavioral questions about your experience and decisions.',
    python: 'Core language, data structures, and problem solving.',
    systemDesign: 'Architecture trade-offs for a scalable system.',
    webDevelopment: 'Frontend, backend, and full-stack fundamentals.',
    database: 'SQL, normalization, transactions, indexing and NoSQL — scored by the fine-tuned DBMS model.',
  };

  static String label(String? type) => labels[type] ?? type ?? '';
}

class Personas {
  const Personas._();
  static const strict = 'strict';
  static const friendly = 'friendly';
  static const technical = 'technical';

  static const all = [strict, friendly, technical];

  static const labels = {strict: 'Strict', friendly: 'Friendly', technical: 'Technical'};

  static const descriptions = {
    strict: 'Direct, no hand-holding. Pushes for precise answers.',
    friendly: 'Warm and encouraging. Gives you room to think aloud.',
    technical: 'Deep-dives into implementation details and edge cases.',
  };

  static String label(String? p) => labels[p] ?? p ?? '';
}

class Difficulty {
  const Difficulty._();
  static const easy = 'easy';
  static const medium = 'medium';
  static const hard = 'hard';

  static const all = [easy, medium, hard];

  static const labels = {easy: 'Easy', medium: 'Medium', hard: 'Hard'};

  static const descriptions = {
    easy: 'Core definitions and fundamentals. Good for a first run.',
    medium: 'Applied questions that need explanation and examples.',
    hard: 'Deep trade-offs, internals and tricky edge cases.',
  };

  static String label(String? d) => labels[d] ?? d ?? '';
}

class SessionStatus {
  const SessionStatus._();
  static const created = 'created';
  static const inProgress = 'in_progress';
  static const completed = 'completed';
  static const interrupted = 'interrupted';

  static const all = [created, inProgress, completed, interrupted];

  static const labels = {
    created: 'Not started',
    inProgress: 'In progress',
    completed: 'Completed',
    interrupted: 'Interrupted',
  };

  static bool isEnded(String? s) => s == completed || s == interrupted;
  static String label(String? s) => labels[s] ?? s ?? '';
}

class CodeLanguages {
  const CodeLanguages._();
  static const python = 'python';
  static const javascript = 'javascript';
  static const java = 'java';
  static const cpp = 'cpp';

  static const all = [python, javascript, java, cpp];

  static const labels = {python: 'Python', javascript: 'JavaScript', java: 'Java', cpp: 'C++'};
}

class ScoringEngines {
  const ScoringEngines._();
  static const modelService = 'model-service';
  static const gemini = 'gemini';
  static const fallback = 'fallback';

  static const labels = {
    modelService: 'SmartPrep scoring engine',
    gemini: 'AI-graded (Gemini)',
    fallback: 'Basic scorer (model service offline)',
  };
}

class ReplaySources {
  const ReplaySources._();
  static const vapi = 'vapi';
  static const client = 'client';
  static const estimated = 'estimated';

  static const labels = {
    vapi: 'Call recording with exact timestamps',
    client: 'Timeline captured during the call',
    estimated: 'Estimated timeline (recorded before replay was available)',
  };
}

class ScoreThresholds {
  const ScoreThresholds._();
  static const strong = 80;
  static const good = 60;
}

/// Hard cap for a voice interview (enforced by VAPI via maxDurationSeconds).
const interviewMaxDurationSeconds = 600;
