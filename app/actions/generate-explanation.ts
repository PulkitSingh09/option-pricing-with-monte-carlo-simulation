'use server';

import { generateText } from 'ai';
import { z } from 'zod';

interface PricingContext {
  optionType: 'call' | 'put';
  spotPrice: number;
  strikePrice: number;
  timeToMaturity: number;
  volatility: number;
  riskFreeRate: number;
  optionPrice: number;
  delta: number;
  gamma: number;
  vega: number;
  theta: number;
  rho: number;
  impliedVolatility?: number;
  marketPrice?: number;
}

const GreeksSchema = z.object({
  delta: z.number().describe('Rate of change of option price with respect to underlying price'),
  gamma: z
    .number()
    .describe('Rate of change of delta with respect to underlying price'),
  vega: z.number().describe('Rate of change of option price with respect to volatility'),
  theta: z.number().describe('Rate of change of option price with respect to time'),
  rho: z.number().describe('Rate of change of option price with respect to interest rate'),
});

const ExplanationSchema = z.object({
  summary: z.string().describe('Brief 1-2 sentence summary of the option pricing'),
  priceJustification: z
    .string()
    .describe('Why this option is priced at this level, in plain English'),
  riskFactors: z.array(z.string()).describe('Top 3-4 risk factors specific to this option'),
  investmentThesis: z.string().describe('When and why an investor would buy this option'),
  warnings: z.array(z.string()).describe('Important caveats or risks to be aware of'),
  nextSteps: z.array(z.string()).describe('Suggested follow-up analyses or scenarios'),
});

/**
 * Generate comprehensive LLM-powered explanation of option pricing
 */
export async function generatePricingExplanation(
  context: PricingContext
): Promise<{
  summary: string;
  priceJustification: string;
  riskFactors: string[];
  investmentThesis: string;
  warnings: string[];
  nextSteps: string[];
}> {
  const optionDescription = `
    Option Type: ${context.optionType.toUpperCase()} option
    Spot Price: $${context.spotPrice.toFixed(2)}
    Strike Price: $${context.strikePrice.toFixed(2)}
    Time to Maturity: ${(context.timeToMaturity * 365).toFixed(0)} days (${context.timeToMaturity.toFixed(3)} years)
    Implied Volatility: ${(context.volatility * 100).toFixed(2)}%
    Risk-Free Rate: ${(context.riskFreeRate * 100).toFixed(2)}%
    
    Greeks (Sensitivities):
    - Delta: ${context.delta.toFixed(4)} (price sensitivity to $1 move in underlying)
    - Gamma: ${context.gamma.toFixed(4)} (delta sensitivity to $1 move in underlying)
    - Vega: ${context.vega.toFixed(4)} (sensitivity to 1% change in volatility)
    - Theta: ${context.theta.toFixed(4)} (daily time decay)
    - Rho: ${context.rho.toFixed(4)} (sensitivity to 1% change in interest rate)
    
    Calculated Price: $${context.optionPrice.toFixed(2)}
  `;

  const prompt = `You are an expert financial analyst explaining option pricing to sophisticated investors.
  
Analyze this option and provide a clear, actionable explanation:

${optionDescription}

Provide your analysis in the following structure:
1. Summary: A concise overview of this option's characteristics
2. Price Justification: Explain why this option is priced at $${context.optionPrice.toFixed(2)}
3. Risk Factors: List the top 3-4 risks specific to this option position
4. Investment Thesis: Explain when and why an investor would buy this option
5. Warnings: Important caveats or conditions that make this option risky
6. Next Steps: Suggested follow-up analyses (e.g., scenario analysis, spread strategies)

Be specific, practical, and factor in all the Greeks in your explanation.
Use concrete examples and reference the specific numbers above.`;

  const result = await generateText({
    model: 'openai/gpt-4o-mini',
    system: `You are a professional financial advisor with deep expertise in derivatives and option pricing. 
Your explanations are clear, accurate, and actionable for institutional traders and analysts.
Always ground your explanations in the specific numbers provided and the Greeks sensitivities.`,
    prompt,
    temperature: 0.7,
    maxTokens: 1500,
  });

  // Parse the response into structured sections
  const text = result.text;
  const sections = parseExplanationSections(text);

  return {
    summary: sections.summary,
    priceJustification: sections.priceJustification,
    riskFactors: sections.riskFactors,
    investmentThesis: sections.investmentThesis,
    warnings: sections.warnings,
    nextSteps: sections.nextSteps,
  };
}

/**
 * Generate detailed Greeks explanations using structured output
 */
export async function generateGreeksExplanation(
  greeks: {
    delta: number;
    gamma: number;
    vega: number;
    theta: number;
    rho: number;
  },
  optionType: 'call' | 'put'
): Promise<Record<string, string>> {
  const prompt = `You are explaining option Greeks to an institutional trader. The option is a ${optionType.toUpperCase()}.
  
Greeks values:
- Delta: ${greeks.delta.toFixed(4)}
- Gamma: ${greeks.gamma.toFixed(4)}
- Vega: ${greeks.vega.toFixed(4)}
- Theta: ${greeks.theta.toFixed(4)}
- Rho: ${greeks.rho.toFixed(4)}

For EACH Greek, provide:
1. What it measures (in 1 sentence)
2. Current value interpretation (in 1-2 sentences)
3. Practical implication (in 1 sentence)

Format: Use clear headings for Delta, Gamma, Vega, Theta, Rho.`;

  const result = await generateText({
    model: 'openai/gpt-4o-mini',
    system:
      'You are an expert in derivatives explaining option Greeks. Be technical but accessible.',
    prompt,
    temperature: 0.7,
    maxTokens: 800,
  });

  return parseGreeksExplanation(result.text);
}

/**
 * Helper: Parse explanation sections from LLM output
 */
function parseExplanationSections(text: string): {
  summary: string;
  priceJustification: string;
  riskFactors: string[];
  investmentThesis: string;
  warnings: string[];
  nextSteps: string[];
} {
  const sections = {
    summary: extractSection(text, 'Summary'),
    priceJustification: extractSection(text, 'Price Justification'),
    riskFactors: extractList(text, 'Risk Factors'),
    investmentThesis: extractSection(text, 'Investment Thesis'),
    warnings: extractList(text, 'Warnings'),
    nextSteps: extractList(text, 'Next Steps'),
  };

  return sections;
}

/**
 * Helper: Extract a single section from text
 */
function extractSection(text: string, sectionName: string): string {
  const regex = new RegExp(
    `(?:${sectionName}|${sectionName.toLowerCase()})[:\\s]*([^\\n]+(?:\\n(?!(?:#{1,6}|\\*\\*|[A-Z][a-z]*[:\\s])))[^\\n]*)*`,
    'i'
  );
  const match = text.match(regex);
  if (match && match[1]) {
    return match[1].trim().replace(/^[\d.]+\s*/, '');
  }
  return text.split('\n').slice(0, 3).join(' ').substring(0, 300);
}

/**
 * Helper: Extract list items from text
 */
function extractList(text: string, sectionName: string): string[] {
  const sectionRegex = new RegExp(
    `(?:${sectionName}|${sectionName.toLowerCase()})\\s*[:\\n]([^#]*?)(?=\\n(?:#{1,6}|[A-Z][a-z]*[:\\s])|$)`,
    'i'
  );
  const match = text.match(sectionRegex);
  if (!match) return [];

  const items = match[1]
    .split('\n')
    .filter((line) => line.trim().match(/^[-*•\d.]/))
    .map((line) => line.replace(/^[-*•\d.]\s*/, '').trim())
    .filter((item) => item.length > 0);

  return items.slice(0, 5);
}

/**
 * Helper: Parse Greeks explanation from LLM output
 */
function parseGreeksExplanation(text: string): Record<string, string> {
  const greeks = ['Delta', 'Gamma', 'Vega', 'Theta', 'Rho'];
  const result: Record<string, string> = {};

  greeks.forEach((greek) => {
    const regex = new RegExp(
      `${greek}[:\\s]*([^]*?)(?=\\n\\n|\\n[A-Z]|$)`,
      'i'
    );
    const match = text.match(regex);
    result[greek.toLowerCase()] = match ? match[1].trim().substring(0, 500) : `${greek} measure of option sensitivity.`;
  });

  return result;
}
