import axios from "axios";
import { logger } from "../utils/logger";
import dotenv from "dotenv";
import { OpenRouterResponse } from "../types/twitter";

dotenv.config();

/**
 * Makes a request to the OpenRouter API using Llama 3.3 70B model
 * @param prompt The system prompt to use
 * @param userPrompt The user prompt to send
 * @param temperature The temperature to use for generation (0-1)
 * @param maxTokens Maximum tokens to generate
 * @returns The parsed JSON response or null if error
 */
export async function callOpenAI<T>(
  prompt: string,
  userPrompt: string,
  temperature: number = 0.5,
  maxTokens: number = 1000,
): Promise<T | null> {
  try {
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openRouterApiKey) {
      logger.error("OpenRouter API key not set");
      return null;
    }

    // Combine system prompt and user prompt
    const fullPrompt = `${prompt}\n\n${userPrompt}`;

    logger.debug("Making OpenRouter API request", {
      model: "meta-llama/llama-3.3-70b-instruct",
      temperature,
    });

    const response = await axios.post<OpenRouterResponse>(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        stream: false,
        model: "meta-llama/llama-3.3-70b-instruct",
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: fullPrompt,
              },
            ],
          },
        ],
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openRouterApiKey}`,
        },
      },
    );

    if (
      response.data &&
      response.data.choices &&
      response.data.choices.length > 0
    ) {
      try {
        // Parse the JSON response from OpenRouter
        const content = response.data.choices[0].message.content;
        logger.debug("Received OpenRouter response");

        // Extract JSON content from the response
        // The model might wrap the JSON in markdown code blocks or add extra text
        const jsonMatch =
          content.match(/```(?:json)?\s*([\s\S]*?)\s*```/) ||
          content.match(/({[\s\S]*})/);

        const jsonContent = jsonMatch ? jsonMatch[1] : content;

        return JSON.parse(jsonContent) as T;
      } catch (parseError) {
        logger.error("Error parsing OpenRouter response:", parseError);
        logger.debug(
          "Raw OpenRouter response:",
          response.data.choices[0].message.content,
        );
        return null;
      }
    }

    logger.error("Failed to get usable response from OpenRouter");
    return null;
  } catch (error) {
    logger.error("Error in OpenRouter API call:", error);
    return null;
  }
}
