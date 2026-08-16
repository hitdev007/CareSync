import OpenAI from "openai";

// Lazy client — created on first use so a missing key doesn't crash startup
let _client: OpenAI | null = null;
function getClient(): OpenAI {
  if (!_client) {
    _client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return _client;
}

export interface AIAnalysisResult {
  approvalLikelihood: number;
  reasoning: string;
  riskFactors: string[];
  missingDocFlags: string[];
  alternatives: Array<{ procedure: string; cost: number; savings: number }>;
  costNarrative: string;
}

export async function analyzeAuthorization(params: {
  procedureCode: string;
  procedureDescription: string;
  procedureCategory: string;
  diagnosisCodes: string[];
  urgency: string;
  clinicalJustification: string;
  insuranceProvider: string;
  typicalCost: number | null;
}): Promise<AIAnalysisResult> {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const prompt = `You are a prior authorization specialist AI for a healthcare platform. Analyze this PA request and return a JSON object.

Procedure: ${params.procedureCode} — ${params.procedureDescription} (${params.procedureCategory})
Diagnosis Codes (ICD-10): ${params.diagnosisCodes.join(", ")}
Urgency: ${params.urgency}
Clinical Justification: ${params.clinicalJustification}
Insurance Provider: ${params.insuranceProvider}
Typical Procedure Cost: ${params.typicalCost ? `$${params.typicalCost.toLocaleString()}` : "Unknown"}

Return ONLY valid JSON matching this exact schema, no markdown, no extra text:
{
  "approvalLikelihood": <integer 0–100>,
  "reasoning": "<2–3 sentence plain-English prediction explanation>",
  "riskFactors": ["<risk factor 1>", "<risk factor 2>"],
  "missingDocFlags": ["<missing doc 1>"],
  "alternatives": [
    { "procedure": "<alternative procedure name>", "cost": <integer USD>, "savings": <integer USD> }
  ],
  "costNarrative": "<1–2 sentence patient-friendly cost summary>"
}

Rules:
- approvalLikelihood: base on procedure/diagnosis alignment, urgency, and typical payer patterns
- riskFactors: 1–4 specific denial risk factors; empty array if none
- missingDocFlags: list documentation that appears absent or weak given the justification text
- alternatives: 0–2 lower-cost or higher-approval alternatives; empty array if none applicable
- Do NOT include any PHI (no patient names, DOBs, member IDs, addresses)
- Keep all text concise and professionally worded`;

  const start = Date.now();
  const response = await getClient().chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2,
    response_format: { type: "json_object" },
  });

  const usage = response.usage;
  const elapsedMs = Date.now() - start;
  // gpt-4o-mini pricing: $0.15/1M input, $0.60/1M output
  const estimatedCost =
    ((usage?.prompt_tokens ?? 0) * 0.00000015) +
    ((usage?.completion_tokens ?? 0) * 0.0000006);
  console.log(
    `[AI] analyzeAuthorization: ${elapsedMs}ms | tokens=${usage?.total_tokens} | est_cost=$${estimatedCost.toFixed(5)}`
  );
  if (estimatedCost > 0.03) {
    console.warn(`[AI] Cost guardrail: $${estimatedCost.toFixed(5)} > $0.03 threshold`);
  }

  const content = response.choices[0]?.message?.content;
  if (!content) throw new Error("Empty response from OpenAI");

  const parsed = JSON.parse(content) as Partial<AIAnalysisResult>;
  return {
    approvalLikelihood: Math.max(0, Math.min(100, Math.round(Number(parsed.approvalLikelihood ?? 50)))),
    reasoning: parsed.reasoning ?? "",
    riskFactors: Array.isArray(parsed.riskFactors) ? parsed.riskFactors : [],
    missingDocFlags: Array.isArray(parsed.missingDocFlags) ? parsed.missingDocFlags : [],
    alternatives: Array.isArray(parsed.alternatives) ? parsed.alternatives : [],
    costNarrative: parsed.costNarrative ?? "",
  };
}
