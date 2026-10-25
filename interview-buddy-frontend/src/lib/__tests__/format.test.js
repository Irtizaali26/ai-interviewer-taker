import { describe, expect, it } from "vitest"

import { formatClock, formatDelta } from "@/lib/format"
import { scoreBand, scoreLabel } from "@/lib/score"

describe("formatClock", () => {
  it("formats minutes and hours", () => {
    expect(formatClock(0)).toBe("00:00")
    expect(formatClock(75.9)).toBe("01:15")
    expect(formatClock(3725)).toBe("1:02:05")
    expect(formatClock(-3)).toBe("00:00")
    expect(formatClock(undefined)).toBe("00:00")
  })
})

describe("formatDelta", () => {
  it("signs the change", () => {
    expect(formatDelta(12)).toBe("+12")
    expect(formatDelta(-4)).toBe("−4")
    expect(formatDelta(0)).toBe("±0")
  })
})

describe("score bands", () => {
  it("uses the 80 / 60 thresholds", () => {
    expect(scoreBand(80)).toBe("strong")
    expect(scoreBand(79)).toBe("good")
    expect(scoreBand(60)).toBe("good")
    expect(scoreBand(59)).toBe("weak")
    expect(scoreLabel(95)).toBe("Strong")
  })
})
