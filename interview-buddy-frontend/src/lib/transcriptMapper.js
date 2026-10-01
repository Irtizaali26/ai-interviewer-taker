// Folds VAPI's flat, role-tagged final-transcript stream into the ordered
// { order, question, answerText, durationSec? } pairs the backend's Transcript
// schema expects. Consecutive same-role entries are merged (deepgram can emit
// several final segments across one continuous turn) rather than treated as
// separate turns. Any candidate speech before the first question is dropped —
// there is no question to attach it to, and fabricating one would corrupt the record.
//
// durationSec is an estimate: time from the end of the interviewer's question
// to the candidate's last final segment. It is only sent when every segment
// has a timestamp (entries restored from the server don't).

export const toTranscriptPairs = (entries) => {
  const pairs = []
  let current = null
  let questionEndAt = null
  let lastAnswerAt = null

  const close = () => {
    if (!current) return
    if (questionEndAt && lastAnswerAt && lastAnswerAt > questionEndAt) {
      const seconds = Math.round((lastAnswerAt - questionEndAt) / 1000)
      if (seconds > 0 && seconds <= 3600) current.durationSec = seconds
    }
    pairs.push(current)
  }

  for (const entry of entries) {
    const text = entry.transcript?.trim()
    if (!text) continue

    if (entry.role === "assistant") {
      if (current && !current.answerText) {
        current.question = `${current.question} ${text}`.trim()
      } else {
        close()
        current = { order: pairs.length, question: text, answerText: "" }
        lastAnswerAt = null
      }
      questionEndAt = entry.at ?? null
    } else if (entry.role === "user" && current) {
      current.answerText = current.answerText ? `${current.answerText} ${text}`.trim() : text
      lastAnswerAt = entry.at ?? null
    }
  }

  close()
  return pairs
}
