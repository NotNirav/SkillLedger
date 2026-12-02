import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { generateText, Output } from 'ai';
import type { z } from 'zod';

export type AgentExecutionMode = 'gemini' | 'deterministic_fallback';

export interface StructuredAgentResponse<T> {
  data: T;
  mode: AgentExecutionMode;
  model: string;
}

export async function runStructuredGeminiAgent<TSchema extends z.ZodTypeAny>(params: {
  system: string;
  prompt: string;
  schema: TSchema;
  fallback: () => z.infer<TSchema>;
  timeoutMs?: number;
}): Promise<StructuredAgentResponse<z.infer<TSchema>>> {
  const apiKey =
    process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return {
      data: params.fallback(),
      mode: 'deterministic_fallback',
      model: 'deterministic-fallback',
    };
  }

  try {
    const provider = createGoogleGenerativeAI({ apiKey });
    const model = provider('gemini-2.5-flash');

    const result = await generateText({
      model,
      system: params.system,
      prompt: params.prompt,
      output: Output.object({ schema: params.schema }),
      abortSignal: AbortSignal.timeout(params.timeoutMs ?? 15000),
    });

    if (!result.output) {
      return {
        data: params.fallback(),
        mode: 'deterministic_fallback',
        model: 'deterministic-fallback',
      };
    }

    return {
      data: result.output as z.infer<TSchema>,
      mode: 'gemini',
      model: 'gemini-2.5-flash',
    };
  } catch {
    return {
      data: params.fallback(),
      mode: 'deterministic_fallback',
      model: 'deterministic-fallback',
    };
  }
}
