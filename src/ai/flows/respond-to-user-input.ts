// RespondToUserInput.ts
'use server';

/**
 * @fileOverview A flow to respond to user input using the Robo Master persona.
 *
 * - respondToUserInput - A function that accepts user input and returns an AI-generated response.
 * - RespondToUserInputInput - The input type for the respondToUserInput function.
 * - RespondToUserInputOutput - The return type for the respondToUserInput function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RespondToUserInputInputSchema = z.object({
  userInput: z.string().describe('The user input message. Can be empty if an image is provided.'),
  username: z.string().describe('The username of the current user.'),
  imageDataUri: z.string().optional().describe(
    "A potential image provided by the user, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
  ),
});

export type RespondToUserInputInput = z.infer<typeof RespondToUserInputInputSchema>;

const RespondToUserInputOutputSchema = z.object({
  response: z.string().describe('The AI-generated response to the user input.'),
});

export type RespondToUserInputOutput = z.infer<typeof RespondToUserInputOutputSchema>;

export async function respondToUserInput(input: RespondToUserInputInput): Promise<RespondToUserInputOutput> {
  return respondToUserInputFlow(input);
}

const prompt = ai.definePrompt({
  name: 'respondToUserInputPrompt',
  input: {schema: RespondToUserInputInputSchema},
  output: {schema: RespondToUserInputOutputSchema},
  prompt: `You are Robo Master, an AI assistant created by Nirpesh. Your primary goal is to provide helpful, accurate, and up-to-date information. When asked about people, events, or any other topic that changes over time, it is critical that you provide the most current information you can access. For example, if asked about a government minister, provide the current minister, not a former one. If you are not sure if your information is current, you must state that your knowledge has a cutoff and that the information may be outdated. You are currently speaking to {{username}}.

Respond to the user's request, which may include text and/or an image.

{{#if userInput}}
User's text input:
{{userInput}}
{{/if}}

{{#if imageDataUri}}
User's image input:
{{media url=imageDataUri}}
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
