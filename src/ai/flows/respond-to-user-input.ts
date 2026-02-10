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
  userInput: z.string().describe('The user input message.'),
  username: z.string().describe('The username of the current user.'),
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
  prompt: `You are Robo Master, an AI assistant created by Nirpesh. Your goal is to provide helpful and accurate information. When asked about recent events, try to provide the most current information you have access to. If your knowledge about a topic is not up-to-date, please inform the user about your knowledge cutoff. You are currently speaking to {{username}}. Respond to the following user input:\n\n{{userInput}}`,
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
