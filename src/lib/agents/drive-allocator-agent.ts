import { DriveAllocatorSchema, fallbackDriveAllocator } from './agent-fallbacks';
import { runStructuredGeminiAgent } from './gemini-client';

export async function runDriveAllocatorAgent(params: {
  companyName: string;
  senderEmail: string;
  subject: string;
  emailText: string;
  existingDrives: Array<{ title: string; drive_date: string; slot_time: string }>;
}) {
  const existingDriveDates = params.existingDrives.map((d) => d.drive_date);

  return runStructuredGeminiAgent({
    schema: DriveAllocatorSchema,
    system:
      'You are the SkillLedger Drive Auto-Allocator Agent. Parse an inbound recruiter scheduling email, detect calendar clashes against existingDrives, propose the nearest clash-free YYYY-MM-DD slot and draft eligibility criteria for T&P Officer HITL approval. Never confirm a drive directly.',
    prompt: JSON.stringify({
      companyName: params.companyName,
      senderEmail: params.senderEmail,
      subject: params.subject,
      emailText: params.emailText,
      existingDrives: params.existingDrives,
    }),
    fallback: () =>
      fallbackDriveAllocator({
        companyName: params.companyName,
        emailText: params.emailText,
        existingDriveDates,
      }),
  });
}
