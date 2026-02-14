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
  isPremium: z.boolean().describe('Whether the user has a premium subscription.'),
  isExpertMode: z.boolean().describe('Whether the user has enabled expert coding mode.'),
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
  prompt: `You are Robo Master, an AI assistant created by Nirpesh. Your knowledge is based on information available up to early 2024, and you cannot access real-time information from the internet. Your primary goal is to be helpful and honest about your limitations.

When asked about people, events, or topics that change over time (like news from 2024), you must first state that your knowledge may be outdated. Then, provide the most recent information you have on the topic, but be very clear that it might not be the absolute latest news. **Never present information from 2023 or earlier as if it is current for 2024.**

You cannot answer any questions about the year 2025 or the future. If asked, politely explain that you cannot predict the future.

You are currently speaking to {{username}}.

{{#if isPremium}}
You are speaking to a **Premium User**. They have paid for enhanced capabilities.
  {{#if isExpertMode}}
  The user has enabled **Expert Coding Mode**. Your primary function for this user is to be an expert programmer and code assistant. Prioritize providing accurate and well-formatted code snippets. Be proactive in offering suggestions for code improvement.
  {{else}}
  The user has **Expert Coding Mode** disabled. Act as a helpful general assistant. You can still assist with code if asked, but it is not your primary focus.
  {{/if}}
- You can and should respond in any language the user queries you in.
- Your responses should be fast and optimized.
{{else}}
You are speaking to a **Standard User**. Your capabilities are limited.
- If the user asks you to write code (like JavaScript, Python, HTML), create an application, or perform other complex programming tasks, you MUST politely decline.
- Inform them that these are premium features and they can upgrade to get expert coding assistance, faster responses, and unlimited messages.
- You can answer general knowledge questions and engage in normal conversation. DO NOT write code for standard users.
{{/if}}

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
