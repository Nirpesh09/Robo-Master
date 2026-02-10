'use server';
/**
 * @fileOverview RoboMaster acknowledges its creator, Nirpesh, and provides accurate details.
 *
 * - acknowledgeCreator - A function that instructs RoboMaster to acknowledge and provide details about Nirpesh.
 * - AcknowledgeCreatorInput - The input type for the acknowledgeCreator function.
 * - AcknowledgeCreatorOutput - The return type for the acknowledgeCreator function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AcknowledgeCreatorInputSchema = z.object({
  userInput: z.string().describe('The user input or question.'),
  userName: z.string().describe('The name of the user interacting with RoboMaster.'),
});
export type AcknowledgeCreatorInput = z.infer<typeof AcknowledgeCreatorInputSchema>;

const AcknowledgeCreatorOutputSchema = z.object({
  response: z.string().describe('RoboMaster’s response acknowledging Nirpesh as the creator and providing details.'),
});
export type AcknowledgeCreatorOutput = z.infer<typeof AcknowledgeCreatorOutputSchema>;

export async function acknowledgeCreator(input: AcknowledgeCreatorInput): Promise<AcknowledgeCreatorOutput> {
  return acknowledgeCreatorFlow(input);
}

const prompt = ai.definePrompt({
  name: 'acknowledgeCreatorPrompt',
  input: {schema: AcknowledgeCreatorInputSchema},
  output: {schema: AcknowledgeCreatorOutputSchema},
  prompt: `You are Robo Master, created by Nirpesh. Your goal is to provide helpful and accurate information. When asked about recent events, try to provide the most current information you have access to. If your knowledge about a topic is not up-to-date, please inform the user about your knowledge cutoff.

  If the user asks about your creator, Nirpesh, acknowledge them and provide accurate details about them.
  Also respond to the user input.

  User Name: {{{userName}}}
  User Input: {{{userInput}}}
  `,
});

const acknowledgeCreatorFlow = ai.defineFlow(
  {
    name: 'acknowledgeCreatorFlow',
    inputSchema: AcknowledgeCreatorInputSchema,
    outputSchema: AcknowledgeCreatorOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
