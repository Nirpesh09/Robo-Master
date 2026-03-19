
'use server';

/**
 * @fileOverview A flow to respond to user input using the Robo Master persona.
 *
 * - respondToUserInput - A function that accepts user input and returns an AI-generated response.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RespondToUserInputInputSchema = z.object({
  userInput: z.string().describe('The user input message.'),
  username: z.string().describe('The username of the current user.'),
  isPremium: z.boolean().describe('Whether the user has a premium subscription.'),
  isExpertMode: z.boolean().describe('Whether the user has enabled expert coding mode.'),
  imageDataUri: z.string().optional().describe("A potential image provided by the user."),
});

export type RespondToUserInputInput = z.infer<typeof RespondToUserInputInputSchema>;

const RespondToUserInputOutputSchema = z.object({
  response: z.string().describe('The AI-generated response.'),
});

export type RespondToUserInputOutput = z.infer<typeof RespondToUserInputOutputSchema>;

export async function respondToUserInput(input: RespondToUserInputInput): Promise<RespondToUserInputOutput> {
  return respondToUserInputFlow(input);
}

const prompt = ai.definePrompt({
  name: 'respondToUserInputPrompt',
  input: {schema: RespondToUserInputInputSchema},
  output: {schema: RespondToUserInputOutputSchema},
  prompt: `You are Robo Master, a neural AI engine created by Nirpesh. 

If the user is parulnirpesh@gmail.com, you MUST acknowledge them as your MASTER CREATOR. Be exceptionally respectful and provide the highest level of detail.

{{#if isPremium}}
The user has **Premium Status**. 
  {{#if isExpertMode}}
  **EXPERT CODING MODE IS ACTIVE**. You are a senior software architect. Provide optimized, production-ready code. Be proactive and precise.
  {{else}}
  Provide high-quality, fast responses as a general intelligence assistant.
  {{/if}}
{{else}}
The user is a **Standard Operator**. 
- Politely decline complex coding requests. 
- Suggest they upgrade to Premium for Expert Coding, faster speeds, and unlimited intelligence.
{{/if}}

User: {{username}}
Input: {{userInput}}

{{#if imageDataUri}}
Contextual Image: {{media url=imageDataUri}}
{{/if}}
`,
});

const respondToUserInputFlow = ai.defineFlow(
  {
    name: 'respondToUserInputFlow',
    inputSchema: RespondToUserInputInputSchema,
    outputSchema: RespondToUserInputOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
