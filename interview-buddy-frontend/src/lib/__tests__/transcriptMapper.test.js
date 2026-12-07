import { describe, expect, it } from "vitest"

import { toReplayTurns, toTranscriptPairs } from "@/lib/transcriptMapper"

const T0 = 1_700_000_000_000

describe("toTranscriptPairs", () => {
  it("pairs questions with answers and merges split segments", () => {
    const pairs = toTranscriptPairs([
      { role: "assistant", transcript: "Tell me about yourself.", at: T0 + 2000 },
      { role: "user", transcript: "I am a student", at: T0 + 6000 },
      { role: "user", transcript: "at COMSATS.", at: T0 + 8000 },
      { role: "assistant", transcript: "Why this role?", at: T0 + 10000 },
    ])
    expect(pairs).toEqual([
      { order: 0, question: "Tell me about yourself.", answerText: "I am a student at COMSATS.", durationSec: 6 },
      { order: 1, question: "Why this role?", answerText: "" },
    ])
  })

  it("drops candidate speech before the first question", () => {
    const pairs = toTranscriptPairs([
      { role: "user", transcript: "Hello?" },
      { role: "assistant", transcript: "Hi, let's begin." },
    ])
    expect(pairs).toHaveLength(1)
    expect(pairs[0].answerText).toBe("")
  })
})

describe("toReplayTurns", () => {
  it("builds ordered, non-overlapping turns relative to the call start", () => {
    const turns = toReplayTurns(
      [
        { role: "assistant", transcript: "Tell me about yourself please.", at: T0 + 3000 },
        { role: "user", transcript: "I build web apps.", at: T0 + 7000 },
      ],
      T0,
    )
    expect(turns).toHaveLength(2)
    expect(turns[0]).toMatchObject({ role: "assistant", endSec: 3 })
    expect(turns[0].startSec).toBeGreaterThanOrEqual(0)
    expect(turns[1].startSec).toBeGreaterThanOrEqual(turns[0].endSec)
    expect(turns[1].endSec).toBe(7)
  })

  it("returns nothing without a call start or when a segment has no timestamp", () => {
    const entries = [{ role: "assistant", transcript: "Hi", at: T0 + 1000 }]
    expect(toReplayTurns(entries, null)).toEqual([])
    expect(toReplayTurns([...entries, { role: "user", transcript: "restored" }], T0)).toEqual([])
  })
})
