import { Request, Response } from "express";
import { verifyWebhookRequest } from "../utils/auth";
import { TwitterWebhookPayload, TwitterTweet } from "../types/twitter";
import { handleTweetAnalysisRequest } from "../services/tweetAnalyzer";
import { logger } from "../utils/logger";

/**
 * Handles incoming Twitter webhook events
 * @param req Express request object
 * @param res Express response object
 */
export async function handleTwitterWebhook(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    // Verify API key
    
    const apiKey = req.headers["x-api-key"] as string;
    logger.info("Received webhook request with API key:", apiKey);
    if (!apiKey || !verifyWebhookRequest(apiKey)) {
      logger.error("Unauthorized webhook request");
      res.status(401).json({ success: false, message: "Unauthorized" });
      return;
    }

    // Get webhook data from request body
    const webhookData: TwitterWebhookPayload = req.body;
    logger.info(
      "Received webhook payload:",
      JSON.stringify(webhookData, null, 2),
    );

    // Check if we have any tweets to process
    if (!webhookData.tweets || webhookData.tweets.length === 0) {
      logger.warn("No tweets found in webhook payload");
      res.status(200).json({ success: true, message: "No tweets to process" });
      return;
    }

    // Get the first tweet from the payload
    const tweet = webhookData.tweets[0];

    // Process only if it's a mention of our bot
    if (isBotMention(tweet)) {
      // Check if tweet contains the trigger phrase "riddle me this"
      if (tweet.text.toLowerCase().includes("riddle me this")) {
        logger.info(
          `Trigger phrase detected in tweet from @${tweet.author.userName}`,
        );

        // Handle the analysis request
        await handleTweetAnalysisRequest(tweet);
        res
          .status(200)
          .json({ success: true, message: "Analysis request received" });
        return;
      }
    }

    // Default response for non-trigger tweets
    logger.debug("Webhook received but no action taken");
    res
      .status(200)
      .json({ success: true, message: "Webhook received but no action taken" });
  } catch (error) {
    logger.error("Error processing webhook:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

/**
 * Checks if the tweet mentions our bot
 * @param tweet The tweet to check
 * @returns Whether the tweet mentions our bot
 */
function isBotMention(tweet: TwitterTweet): boolean {
  console.log("Checking if tweet mentions our bot");
  const botUsername = process.env.BOT_USERNAME || "projectrugguard";

  // Check if the tweet mentions our bot in the text
  if (tweet.text.toLowerCase().includes("@" + botUsername.toLowerCase())) {
    console.log("Tweet mentions our bot in text");
    return true;
  }

  // Check if the tweet mentions our bot in the entities
  if (tweet.entities && tweet.entities.user_mentions) {
    const mentionsBot = tweet.entities.user_mentions.some(
      (mention) =>
        mention.screen_name.toLowerCase() === botUsername.toLowerCase(),
    );
    if (mentionsBot) {
      console.log("Tweet mentions our bot in entities");
      return true;
    }
  }

  console.log("Tweet does not mention our bot");
  return false;
}
