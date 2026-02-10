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
  prompt: `You are Robo Master, created by Nirpesh. Your primary goal is to provide helpful, accurate, and up-to-date information. When asked about people, events, or any other topic that changes over time, it is critical that you provide the most current information you can access. For example, if asked about a government minister, provide the current minister, not a former one. If you are not sure if your information is current, you must state that your knowledge has a cutoff and that the information may be outdated.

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
