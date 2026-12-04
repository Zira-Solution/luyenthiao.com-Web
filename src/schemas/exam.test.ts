import { describe, expect, it } from "vitest"

import { examSchema } from "./exam"

import { normalizeExam } from "@/lib/exam-normalize"
import examMock from "@/mocks/exam-7778495e.json"

describe("normalizeExam", () => {
  const raw = (examMock as { data?: { checkPoint?: unknown } }).data?.checkPoint
  const exam = normalizeExam(raw as never)

  it("parses mock successfully and passes schema", () => {
    expect(exam).not.toBeNull()
    expect(examSchema.safeParse(exam).success).toBe(true)
  })

  it("contains 2 structures with 5 + 6 parts", () => {
    expect(exam?.structures).toHaveLength(2)
    const [listening, rw] = exam?.structures ?? []
    expect(listening?.parts).toHaveLength(5)
    expect(listening?.name).toBe("Listening")
    expect(rw?.parts).toHaveLength(6)
    expect(rw?.name).toBe("Reading - Writing")
    expect(listening?.minutes).toBe(35)
    expect(rw?.minutes).toBe(30)
  })

  it("has details with correct answers across parts", () => {
    const totalCorrect = (exam?.structures ?? []).reduce((acc, s) => {
      return (
        acc +
        s.parts.reduce((pAcc, p) => {
          return (
            pAcc +
            p.questions.reduce((qAcc, q) => {
              return qAcc + q.details.filter((d) => d.correctAnswers.length > 0).length
            }, 0)
          )
        }, 0)
      )
    }, 0)
    expect(totalCorrect).toBeGreaterThan(0)
  })

  it("gives every multichoice question a correctLabel", () => {
    const mcQuestions = (exam?.structures ?? []).flatMap((s) =>
      s.parts.filter((p) => p.kind === "multichoice").flatMap((p) => p.questions),
    )
    expect(mcQuestions.length).toBeGreaterThan(0)
    for (const q of mcQuestions) {
      expect(q.correctLabel).toBeTruthy()
    }
  })

  it("maps part kinds correctly", () => {
    const kinds = (exam?.structures ?? []).flatMap((s) => s.parts.map((p) => p.kind))
    expect(kinds).toContain("dragdrop")
    expect(kinds).toContain("matching")
    expect(kinds).toContain("multichoice")
    expect(kinds).toContain("gapfill")
  })

  it("keeps listening gapfill as text-input form (no wordBox options)", () => {
    const listening = exam?.structures[0]
    const l2 = listening?.parts[1]
    expect(l2?.kind).toBe("gapfill")
    // L2 uses text input → các detail không được gán options từ wordBox (vì không có wordBox)
    expect(l2?.wordBox).toBeUndefined()
  })

  it("derives story title fixup options for RW3 detail 6", () => {
    const rw = exam?.structures[1]
    const story = rw?.parts[2]
    const titleDetail = story?.questions[0]?.details.find((d) => d.label === "6")
    expect(titleDetail?.options).toHaveLength(3)
    expect(titleDetail?.correctAnswers).toEqual(["Jim had a weird dream"])
  })

  it("parses compact DB exams where optional minutes, isExample, correctAnswers and sampleAnswer are omitted", () => {
    const parsed = examSchema.parse({
      id: "compact-1",
      name: "Compact Exam",
      levelSlug: "flyers",
      structures: [
        {
          id: "s1",
          name: "Reading & Writing",
          parts: [
            {
              id: "p1",
              kind: "multichoice",
              questions: [
                {
                  id: "q1",
                  title: "Question 1",
                  correctLabel: "A",
                  details: [{ id: "d1", label: "A", text: "Blue" }],
                },
              ],
            },
            {
              id: "p2",
              kind: "write",
              maxScore: 5,
              prompt: { title: "Essay", instruction: "Write about today." },
            },
            {
              id: "p3",
              kind: "write",
              maxScore: 5,
              prompt: { text: "Write about your school day.", minWords: 30 },
            },
            {
              id: "p4",
              kind: "speak",
              speakKind: "choose",
              maxScore: 5,
              speakQuestions: [
                {
                  id: "sq-1",
                  prompt: "Point to the cat",
                  choices: [
                    { id: "c1", label: "🐱" },
                    { id: "c2", label: "🐶" },
                  ],
                  correctChoiceId: "c1",
                },
              ],
            },
          ],
        },
      ],
    })
    expect(parsed.structures[0]?.minutes).toBe(15)
    expect(parsed.structures[0]?.parts[0]?.questions[0]?.isExample).toBe(false)
    expect(parsed.structures[0]?.parts[1]?.prompt?.sampleAnswer).toBe("")
    expect(parsed.structures[0]?.parts[2]?.prompt?.text).toBe("Write about your school day.")
    expect(parsed.structures[0]?.parts[3]?.speakQuestions?.[0]?.kind).toBe("choose")
    expect(parsed.structures[0]?.parts[3]?.speakQuestions?.[0]?.prompt).toBe("Point to the cat")
  })
})