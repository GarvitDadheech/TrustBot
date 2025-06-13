import { logger } from "./logger";

/**
 * Verify if a webhook request is authentic by checking API key
 * @param receivedApiKey API key from request headers
 * @returns Whether the request is authorized
 */
export function verifyWebhookRequest(receivedApiKey: string): boolean {
  const expectedApiKey = process.env.TWITTER_API_KEY;

  if (!expectedApiKey) {
    logger.error("TWITTER_API_KEY is not set in environment variables");
    return false;
  }

  return receivedApiKey === expectedApiKey;
}
