import {
  TwitterTweet,
  TwitterUser,
  UserAnalysisResult,
} from "../types/twitter";
import { getUserInfo, createReplyTweet } from "./twitterApi";
import { getTrustedFollowers } from "../utils/trustedFollowers";
import { getFollowersList } from "./followerService";
import { analyzeTweetTopics } from "./tweetContentAnalyzer";
import { logger } from "../utils/logger";
import {
  getAccountAge,
  getFollowerRatio,
  formatFollowerRatio,
  formatUserDescription,
  truncateTwitterReply,
} from "../utils/format";

/**
 * Handle a tweet analysis request
 * @param tweet The tweet requesting analysis
 */
export async function handleTweetAnalysisRequest(
  tweet: TwitterTweet,
): Promise<void> {
  try {
    // Only process if it's a reply
    if (!tweet.isReply || !tweet.inReplyToUserId) {
      logger.info("Not a reply or missing inReplyToUserId, skipping analysis");
      return;
    }

    // Get the original tweet author's username
    const targetUsername = tweet.inReplyToUsername;
    if (!targetUsername) {
      logger.error("No target username found");
      return;
    }

    logger.info(`Analyzing account: ${targetUsername}`);

    // Get user information
    const userInfo = await getUserInfo(targetUsername);
    if (!userInfo) {
      logger.error(`Failed to get user info for ${targetUsername}`);
      await createReplyTweet(
        tweet.id,
        `Sorry, I couldn't analyze @${targetUsername}. The account may be private or doesn't exist.`,
      );
      return;
    }

    // Get followers
    const followers = await getFollowersList(targetUsername);

    // Find trusted accounts that follow this user
    const trustedFollowers = getTrustedFollowers(followers);

    // Calculate account age using the utility function
    const accountAge = getAccountAge(userInfo.createdAt);

    // Calculate follower to following ratio using the utility function
    const followerRatio = getFollowerRatio(
      userInfo.followers,
      userInfo.following,
    );

    // Analyze user's tweet content using LLM
    const analysis = await analyzeTweetTopics(
      targetUsername,
      userInfo,
      accountAge,
      followerRatio,
      trustedFollowers,
    );

    if (!analysis) {
      logger.error(`Failed to analyze tweets for ${targetUsername}`);
      await createReplyTweet(
        tweet.id,
        `Sorry, I couldn't analyze @${targetUsername}'s tweets. Please try again later.`,
      );
      return;
    }

    // Get the reply directly from the analysis result or create a fallback
    let replyMessage = analysis.reply;

    // If no reply or reply doesn't follow format, create a fallback
    if (
      !replyMessage ||
      !replyMessage.includes("Age:") ||
      !replyMessage.includes("F/F:") ||
      !replyMessage.includes("Info:")
    ) {
      const trustScore = analysis.trustAnalysis?.score || 50;
      const verdict =
        analysis.trustAnalysis?.verdict || "Neutral - Exercise Caution";

      // Create trusted by text with proper handling of no trusted followers
      const trustedByText =
        trustedFollowers.length > 0
          ? `Trusted by: ${trustedFollowers.slice(0, 2).join(", ")}`
          : "Trusted by: Not followed by any trusted accounts";

      replyMessage = `Trust report for @${targetUsername}
Age: ${accountAge.humanReadable}
F/F: ${formatFollowerRatio(userInfo.followers, userInfo.following)}
Bio: ${formatUserDescription(userInfo.description)}
Engagement: Avg ${analysis.overallEngagement.averageLikes} likes, ${
        analysis.overallEngagement.averageRetweets
      } RTs
Writes about: ${analysis.mainTopics.slice(0, 2).join(", ")}
${trustedByText}
Verdict: ${verdict} (${trustScore}/100)
Always DYOR.`;
    } else if (!replyMessage.includes(`Trust report for @${targetUsername}`)) {
      // Add the Trust report line if it's missing
      replyMessage = `Trust report for @${targetUsername}\n${replyMessage}`;
    }

    // Post the reply
    await createReplyTweet(tweet.id, truncateTwitterReply(replyMessage));

    logger.info(`Analysis completed for ${targetUsername}`);
  } catch (error) {
    logger.error("Error handling tweet analysis request:", error);
  }
}
