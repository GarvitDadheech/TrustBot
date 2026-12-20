import axios from "axios";
import { logger } from "../utils/logger";
import dotenv from "dotenv";
import {
  TwitterUser,
  TwitterTweetResponse,
  TweetTopicsAnalysis,
} from "../types/twitter";
import { analyzeTwitterUser } from "./twitterAnalysisService";
import { getAccountAge, getFollowerRatio } from "../utils/format";

dotenv.config();

/**
 * Fetch the last tweets for a Twitter user
 * @param username Twitter username to fetch tweets for
 * @returns Array of tweets or null if error
 */
export async function fetchUserLastTweets(
  username: string,
): Promise<TwitterTweetResponse["data"]["tweets"] | null> {
  try {
    const apiKey = process.env.TWITTER_API_KEY;
    if (!apiKey) {
      logger.error("Twitter API key not set");
      return null;
    }

    logger.info(`Fetching last tweets for ${username}`);

    const baseUrl = (
      process.env.TWITTER_API_URL || "https://api.twitterapi.io"
    ).replace(/\/+$/, "");
    const options = {
      method: "GET",
      url: `${baseUrl}/twitter/user/last_tweets`,
      maxRedirects: 0, // Never forward the read key to a redirect target.
      params: {
        userName: username,
        count: 20, // Get last 20 tweets
      },
      headers: {
        "X-API-Key": apiKey,
      },
    };

    const response = await axios.request<TwitterTweetResponse>(options);

    // Log the structure of the response for debugging
    logger.debug(
      `Response structure: ${JSON.stringify(Object.keys(response.data))}`,
    );

    if (response.data && response.data.status === "success") {
      if (
        response.data.data &&
        response.data.data.tweets &&
        response.data.data.tweets.length > 0
      ) {
        // Filter out replies and retweets
        const originalTweets = response.data.data.tweets.filter(
          (tweet) => !tweet.isReply,
        );

        // Take at most 20 original tweets
        const limitedTweets = originalTweets.slice(0, 20);

        logger.info(
          `Retrieved ${limitedTweets.length} original tweets for ${username} (filtered from ${response.data.data.tweets.length} total tweets)`,
        );
        return limitedTweets;
      } else {
        logger.warn(`No tweets found in response for ${username}`);
        logger.debug(`Response data: ${JSON.stringify(response.data.data)}`);
        return null;
      }
    }

    logger.warn(`Failed to get tweets for ${username}:`, response.data);
    return null;
  } catch (error) {
    // Axios errors include the request headers.
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    logger.error(
      status === 410
        ? "Tweet endpoint retired (HTTP 410). Check TWITTER_API_URL and its key."
        : `Error fetching tweets for ${username}`,
    );
    return null;
  }
}

/**
 * Main function to analyze a user's tweet content
 * @param username Twitter username to analyze
 * @param userInfo User profile information
 * @param accountAge Account age information
 * @param followerRatio Follower to following ratio
 * @param trustedFollowers List of trusted accounts following the user
 * @returns Analysis of user's tweet topics
 */
export async function analyzeTweetTopics(
  username: string,
  userInfo: TwitterUser,
  accountAge: { days: number; humanReadable: string },
  followerRatio: number,
  trustedFollowers: string[],
): Promise<TweetTopicsAnalysis | null> {
  try {
    logger.info(`Starting tweet analysis for ${username}`);

    // Fetch the user's last tweets
    const tweets = await fetchUserLastTweets(username);
    if (!tweets || tweets.length === 0) {
      logger.warn(`No tweets found for ${username}`);
      return null;
    }

    logger.info(`Successfully fetched ${tweets.length} tweets for ${username}`);

    // Use LLM to analyze the user
    return await analyzeTwitterUser(
      userInfo,
      tweets,
      accountAge,
      followerRatio,
      trustedFollowers,
    );
  } catch (error) {
    logger.error(`Error analyzing tweets for ${username}:`, error);
    return null;
  }
}
