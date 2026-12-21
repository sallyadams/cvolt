import { NextRequest, NextResponse } from "next/server"
import { CLAUDE_MODEL } from "@/lib/ai-model"
import { prisma } from "@/lib/prisma"
import Anthropic from "@anthropic-ai/sdk"
import { requireAuthAndFeature, incrementAICredits, reserveFreeAiUse } from "@/lib/middleware"
import { resolveCvText } from "@/lib/cv-text"

function stripCodeFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim()
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuthAndFeature("ats_scans")
    if (auth instanceof NextResponse) return auth
    const { userId } = auth

    const body = await req.json().catch(() => ({}))
    const { cv_id, job_id } = body as { cv_id?: string; job_id?: string }

    if (!cv_id) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 })
    }

    const cv = await prisma.cVDocument.findFirst({
      where: { id: cv_id, userId },
    })
    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 })
    }

    const cvText = resolveCvText(cv)

    if (!cvText) {
      return NextResponse.json(
        { error: "CV content could not be read. Please re-upload your CV." },
        { status: 422 }
      )
    }

    let jobDescription = ""
    if (job_id) {
      const job = await prisma.jobDescription.findFirst({
        where: { id: job_id, userId },
      })
      jobDescription = job?.rawText || ""
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { subscriptionTier: true },
    })
    if (!user) return NextResponse.json({ error: "Account not found" }, { status: 404 })
    const isPremium = ["starter", "pro", "premium"].includes(user.subscriptionTier)

    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      console.error("[ats-scan] ANTHROPIC_API_KEY not set")
      return NextResponse.json({ error: "AI service unavailable" }, { status: 500 })
    }

    const anthropic = new Anthropic(isPremium ? { apiKey } : { apiKey, maxRetries: 0 })

    const systemPrompt = `You are an ATS (Applicant Tracking System) expert. Analyze the CV against the job description (if provided).
Return ONLY valid JSON with NO markdown, NO code fences, NO extra text — just the raw JSON object:
{
  "overall_score": <0-100>,
  "keyword_analysis": {
    "matched": [{ "keyword": "", "frequency": 0, "context": "" }],
    "missing_critical": [""],
    "missing_beneficial": [""],
    "overused": [""]
  },
  "format_score": <0-100>,
  "format_issues": [""],
  "section_scores": {
    "summary": <0-100>,
    "experience": <0-100>,
    "skills": <0-100>,
    "education": <0-100>
  },
  "top_3_fixes": [{ "fix": "", "impact": "high|medium|low", "effort": "5min|15min|30min" }],
  "verdict": "<1 sentence honest assessment>"
}`

    const jobSection = jobDescription
      ? `JOB DESCRIPTION:\n${jobDescription}\n\n`
      : "No job description provided — perform a general ATS analysis.\n\n"

    const userMessage = `${isPremium ? jobSection : jobSection.slice(0, 12000)}CANDIDATE CV:\n${isPremium ? cvText : cvText.slice(0, 20000)}`

    if (!isPremium && !(await reserveFreeAiUse(userId, "scan"))) {
      return NextResponse.json({ error: "The free scan has already been used.", upgrade_required: true }, { status: 402 })
    }

    console.log(`[ats-scan] Starting scan for cv=${cv_id} user=${userId} textLen=${cvText.length}`)

    const response = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: 4000,
      system: systemPrompt,
      messages: [{ role: "user", content: userMessage }],
    })

    const parsedContent = response.content[0]
    if (parsedContent.type !== "text") {
      throw new Error("Unexpected non-text response from AI")
    }

    let result
    try {
      result = JSON.parse(stripCodeFences(parsedContent.text))
    } catch {
      console.error("[ats-scan] JSON parse failed. Raw response:", parsedContent.text.slice(0, 500))
      return NextResponse.json({ error: "Failed to analyze CV" }, { status: 500 })
    }

    const scan = await prisma.aTSScan.create({
      data: {
        userId,
        cvId: cv_id,
        jobId: job_id ?? null,
        overallScore: result.overall_score,
        keywordMatches: JSON.stringify(result.keyword_analysis),
        formatIssues: JSON.stringify(result.format_issues),
        recommendations: JSON.stringify(result.top_3_fixes),
      },
    })

    await incrementAICredits(userId)

    await prisma.analyticsEvent.create({
      data: {
        userId,
        eventName: "scan_completed",
        properties: JSON.stringify({
          type: "ats",
          score: result.overall_score,
          has_job: !!job_id,
        }),
      },
    })

    console.log(`[ats-scan] Scan complete. score=${result.overall_score} scanId=${scan.id}`)

    return NextResponse.json({
      scanId: scan.id,
      is_premium: isPremium,
      ...result,
    })
  } catch (error) {
    console.error("[ats-scan] Unhandled error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
