import { describe, expect, it } from "vitest"

import { activeTurnIndex, isSpeaking, timelinePercent } from "@/lib/replay"

const turns = [
  { role: "assistant", text: "Q1", startSec: 1, endSec: 3 },
  { role: "user", text: "A1", startSec: 4, endSec: 9 },
  { role: "assistant", text: "Q2", startSec: 10, endSec: 12 },
]

describe("activeTurnIndex", () => {
  it("is -1 before the first turn starts", () => {
    expect(activeTurnIndex(turns, 0)).toBe(-1)
    expect(activeTurnIndex([], 5)).toBe(-1)
  })

  it("returns the last turn that has started, including the pause after it", () => {
    expect(activeTurnIndex(turns, 1)).toBe(0)
    expect(activeTurnIndex(turns, 3.5)).toBe(0)
    expect(activeTurnIndex(turns, 4)).toBe(1)
    expect(activeTurnIndex(turns, 11)).toBe(2)
    expect(activeTurnIndex(turns, 999)).toBe(2)
  })
})

describe("isSpeaking", () => {
  it("is true only inside the spoken span", () => {
    expect(isSpeaking(turns[1], 5)).toBe(true)
    expect(isSpeaking(turns[1], 9.5)).toBe(false)
    expect(isSpeaking(undefined, 5)).toBe(false)
  })
})

describe("timelinePercent", () => {
  it("clamps to 0–100 and handles an empty timeline", () => {
    expect(timelinePercent(5, 10)).toBe(50)
    expect(timelinePercent(-1, 10)).toBe(0)
    expect(timelinePercent(20, 10)).toBe(100)
    expect(timelinePercent(5, 0)).toBe(0)
  })
})
