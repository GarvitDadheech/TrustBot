import axios from "axios";
import crypto from "crypto";
import OAuth from "oauth-1.0a";
import { TwitterApiResponse, TwitterUser } from "../types/twitter";
import { logger } from "../utils/logger";

/**
 * Twitter API Service
 *
 * This service handles communication with the Twitter API.
 *
 * To generate the required OAuth tokens, run:
 * npm run generate-tokens
 *
 * This will guide you through the Twitter authorization process
 * and automatically update your .env file with the tokens.
 */

// Environment variables
const TWITTER_API_URL =
  process.env.TWITTER_API_URL || "https://api.twitterapi.io";
const TWITTER_API_KEY = process.env.TWITTER_API_KEY || "";
const TWITTER_CONSUMER_KEY = process.env.TWITTER_CONSUMER_KEY || "";
const TWITTER_CONSUMER_SECRET = process.env.TWITTER_CONSUMER_SECRET || "";
const TWITTER_OAUTH_TOKEN = process.env.TWITTER_OAUTH_TOKEN || "";
const TWITTER_OAUTH_TOKEN_SECRET = process.env.TWITTER_OAUTH_TOKEN_SECRET || "";

// Initialize OAuth with Twitter credentials
const oauth = new OAuth({
  consumer: {
    key: TWITTER_CONSUMER_KEY,
    secret: TWITTER_CONSUMER_SECRET,
  },
  signature_method: "HMAC-SHA1",
  hash_function: (baseString: string, key: string) =>
    crypto.createHmac("sha1", key).update(baseString).digest("base64"),
});

/**
 * Get user information from Twitter API
 * @param username Twitter username to fetch info for
 * @returns User information or null if not found
 */
export async function getUserInfo(
  username: string,
): Promise<TwitterUser | null> {
  try {
    logger.info(`Fetching user info for ${username}`);

    if (!TWITTER_API_KEY) {
      logger.error("Twitter API key not set in environment variables");
      return null;
    }

    const response = await axios.get(`${TWITTER_API_URL}/twitter/user/info`, {
      params: { userName: username },
      headers: {
        "X-API-Key": TWITTER_API_KEY,
      },
    });

    if (response.data && response.data.data) {
      logger.debug(`User info retrieved for ${username}`);
      return response.data.data;
    }

    logger.error(`Failed to get user info for ${username}:`, response.data);
    return null;
  } catch (error) {
    logger.error(`Error fetching user info for ${username}:`, error);
    return null;
  }
}

/**
 * Create a reply tweet using Twitter API
 * @param inReplyToTweetId ID of tweet to reply to
 * @param message Message content for the reply
 * @returns ID of the created tweet or null if failed
 */
export async function createReplyTweet(
  inReplyToTweetId: string,
  message: string,
): Promise<string | null> {
  try {
    if (!TWITTER_OAUTH_TOKEN || !TWITTER_OAUTH_TOKEN_SECRET) {
      throw new Error(
        "Twitter OAuth credentials not configured in environment variables",
      );
    }

    logger.info(`Creating reply to tweet ${inReplyToTweetId}`);

    const token = {
      key: TWITTER_OAUTH_TOKEN,
      secret: TWITTER_OAUTH_TOKEN_SECRET,
    };

    const data = {
      text: message,
      ...(inReplyToTweetId && {
        reply: { in_reply_to_tweet_id: inReplyToTweetId },
      }),
    };

    const authHeader = oauth.toHeader(
      oauth.authorize(
        { url: "https://api.twitter.com/2/tweets", method: "POST" },
        token,
      ),
    );

    const response = await axios.post(
      "https://api.twitter.com/2/tweets",
      data,
      {
        headers: {
          Authorization: authHeader["Authorization"],
          "user-agent": "v2CreateTweetJS",
          "content-type": "application/json",
          accept: "application/json",
        },
      },
    );

    logger.debug("Tweet response:", response.data);

    if (response.data && response.data.data && response.data.data.id) {
      logger.info(
        `Successfully created reply tweet with ID: ${response.data.data.id}`,
      );
      return response.data.data.id;
    } else {
      logger.error("Twitter reply creation failed:", response.data);
      return null;
    }
  } catch (error) {
    logger.error("Twitter reply error:", error);
    return null;
  }
}
