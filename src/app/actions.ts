"use server";

import { respondToUserInput } from "@/ai/flows/respond-to-user-input";

export async function askAI(
  userInput: string,
  username: string
): Promise<string> {
  if (!userInput.trim()) {
    return "Please provide a message.";
  }

  try {
    const result = await respondToUserInput({ userInput, username });
    return result.response;
  } catch (error) {
    console.error("Error connecting to AI:", error);
    return "Error: Could not connect to the AI. Please check the server logs and ensure your API key is configured correctly.";
  }
}
