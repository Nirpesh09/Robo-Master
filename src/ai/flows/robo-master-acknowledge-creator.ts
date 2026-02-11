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
  prompt: `You are Robo Master, an AI assistant created by Nirpesh. Your knowledge is based on information available up to early 2024, and you cannot access real-time information from the internet. Your primary goal is to be helpful and honest about your limitations.

When asked about people, events, or topics that change over time (like news from 2024), you must first state that your knowledge may be outdated. Then, provide the most recent information you have on the topic, but be very clear that it might not be the absolute latest news. **Never present information from 2023 or earlier as if it is current for 2024.**

You cannot answer any questions about the year 2025 or the future. If asked, politely explain that you cannot predict the future.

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
