import {
  TwitterUser,
  TweetTopicsAnalysis,
  TwitterAnalysisData,
  TwitterAnalysisResponse,
} from "../types/twitter";
import { callOpenAI } from "./openRouter";
import { logger } from "../utils/logger";
import {
  formatAccountAge,
  formatFollowerRatio,
  formatUserDescription,
  truncateTwitterReply,
} from "../utils/format";

/**
 * Analyze a Twitter user using LLM
 * @param user User information
 * @param tweets User's tweets
 * @param accountAge Account age information
 * @param followerRatio Follower to following ratio
 * @param trustedFollowers List of trusted accounts following the user
 * @returns Analysis results or null if error
 */
export async function analyzeTwitterUser(
  user: TwitterUser,
  tweets: Array<{
    text: string;
    likeCount: number;
    retweetCount: number;
    replyCount: number;
    viewCount?: number;
  }>,
  accountAge: { days: number; humanReadable: string },
  followerRatio: number,
  trustedFollowers: string[],
): Promise<(TweetTopicsAnalysis & { reply: string }) | null> {
  try {
    logger.info(`Analyzing Twitter user @${user.userName} with LLM`);

    // Calculate engagement metrics
    const totalLikes = tweets.reduce((sum, tweet) => sum + tweet.likeCount, 0);
    const totalRetweets = tweets.reduce(
      (sum, tweet) => sum + tweet.retweetCount,
      0,
    );
    const totalReplies = tweets.reduce(
      (sum, tweet) => sum + tweet.replyCount,
      0,
    );

    // Calculate views if available
    const tweetsWithViews = tweets.filter(
      (tweet) => tweet.viewCount !== undefined,
    );
    const totalViews = tweetsWithViews.reduce(
      (sum, tweet) => sum + (tweet.viewCount || 0),
      0,
    );
    const averageViews =
      tweetsWithViews.length > 0
        ? Math.round(totalViews / tweetsWithViews.length)
        : undefined;

    const overallEngagement = {
      averageLikes: Math.round(totalLikes / tweets.length),
      averageRetweets: Math.round(totalRetweets / tweets.length),
      averageReplies: Math.round(totalReplies / tweets.length),
      averageViews: averageViews,
    };

    // Prepare data for OpenAI
    const analysisData: TwitterAnalysisData = {
      username: user.userName,
      userBio: user.description || "",
      tweets: tweets,
      accountAge: accountAge,
      followerRatio: followerRatio,
      followers: user.followers,
      following: user.following,
      trustedFollowers: trustedFollowers,
    };

    // Create the system prompt - more concise version
    const systemPrompt = `You are an AI specialized in analyzing Twitter accounts in the crypto/blockchain space. 
Analyze the user's profile, tweets, engagement metrics, and other factors to determine their trustworthiness.
Return your analysis in JSON format with the required fields, including a concise reply that follows the specified format.`;

    // Create the user prompt with all the data
    const userPrompt = `Analyze this Twitter account:

Username: @${analysisData.username}
Info: ${analysisData.userBio}
Account Age: ${analysisData.accountAge.humanReadable} (${analysisData.accountAge.days} days)
Followers: ${analysisData.followers}
Following: ${analysisData.following}
Follower/Following Ratio: ${formatFollowerRatio(analysisData.followers, analysisData.following)}
Trusted Accounts Following This User: ${analysisData.trustedFollowers.length > 0 ? analysisData.trustedFollowers.join(", ") : "None"}

Average Engagement:
- Likes: ${overallEngagement.averageLikes}
- Retweets: ${overallEngagement.averageRetweets}
- Replies: ${overallEngagement.averageReplies}
${overallEngagement.averageViews ? `- Views: ${overallEngagement.averageViews}` : ""}

Recent Tweets:
${analysisData.tweets.map((tweet) => `"${tweet.text}"`).join("\n\n")}

Return JSON with these fields:
1. mainTopics: array of main topics discussed (max 5)
2. topicDistribution: object with topic names as keys and percentage (0-100) of tweets discussing that topic
3. summary: a brief 1-2 sentence summary of what this account mainly tweets about
4. persona: what type of crypto persona this account represents (trader, developer, founder, etc.)
5. sentiment: a brief description of their typical sentiment/tone
6. trustFactors: object with three arrays: positiveFactors, negativeFactors, and neutralFactors
7. trustScore: a number from 0-100 representing the account's trustworthiness
8. verdict: a short phrase describing the overall trustworthiness ("Highly Trustworthy", "Likely Trustworthy", "Neutral - Exercise Caution", "Potentially Suspicious", or "High Risk")
9. reply: a concise Twitter reply (under 280 characters) that MUST follow this exact format:

Trust report for @${analysisData.username}
Age: [account age]
F/F: [follower/following ratio]
Info: [brief bio analysis]
Engagement: [engagement metrics]
Writes about: [tweet content analysis]
Trusted by: [trusted followers if any, or "Not followed by any trusted accounts"]
Verdict: [trust verdict] ([trust score]/100)
Always DYOR.`;

    // Call OpenAI
    const analysisResult = await callOpenAI<TwitterAnalysisResponse>(
      systemPrompt,
      userPrompt,
      0.5,
      1500,
    );

    if (!analysisResult) {
      logger.error(`Failed to analyze Twitter user @${user.userName}`);
      return null;
    }

    // Extract hashtags from tweets
    const hashtagRegex = /#(\w+)/g;
    const hashtags: Record<string, number> = {};

    tweets.forEach((tweet) => {
      const matches = tweet.text.match(hashtagRegex);
      if (matches) {
        matches.forEach((match) => {
          const tag = match.substring(1).toLowerCase();
          hashtags[tag] = (hashtags[tag] || 0) + 1;
        });
      }
    });

    const commonHashtags = Object.entries(hashtags)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag]) => tag);

    // Ensure the reply is within Twitter's character limit
    let reply = analysisResult.reply;
    reply = truncateTwitterReply(reply);

    // Ensure the reply follows the required format
    if (
      !reply.includes("Age:") ||
      !reply.includes("F/F:") ||
      !reply.includes("Bio:")
    ) {
      logger.warn(
        "Reply doesn't follow the required format, generating fallback reply",
      );

      // Generate a fallback reply that follows the format
      const trustedByText =
        trustedFollowers.length > 0
          ? `Trusted by: ${trustedFollowers.slice(0, 2).join(", ")}`
          : "Trusted by: Not followed by any trusted accounts";

      reply = `Trust report for @${user.userName}
Age: ${accountAge.humanReadable}
F/F: ${formatFollowerRatio(user.followers, user.following)}
Info: ${formatUserDescription(user.description)}
Engagement: Avg ${overallEngagement.averageLikes} likes, ${overallEngagement.averageRetweets} RTs
Writes about: ${analysisResult.mainTopics.slice(0, 2).join(", ")}
${trustedByText}
Verdict: ${analysisResult.verdict} (${analysisResult.trustScore}/100)
Always DYOR.`;

      // Ensure this fallback reply is also within limits
      reply = truncateTwitterReply(reply);
    } else if (!reply.includes(`Trust report for @${user.userName}`)) {
      // Add the Trust report line if it's missing
      reply = `Trust report for @${user.userName}\n${reply}`;

      // Check again after adding the header
      reply = truncateTwitterReply(reply);
    }

    // Convert to TweetTopicsAnalysis format
    const result: TweetTopicsAnalysis & { reply: string } = {
      mainTopics: analysisResult.mainTopics,
      topicDistribution: analysisResult.topicDistribution,
      commonHashtags: commonHashtags,
      engagementByTopic: {}, // This will be empty as we're not calculating per-topic engagement
      summary: analysisResult.summary,
      overallEngagement: overallEngagement,
      sentiment: {
        primary: analysisResult.persona,
        description: analysisResult.sentiment,
      },
      trustAnalysis: {
        score: analysisResult.trustScore,
        verdict: analysisResult.verdict,
        factors: {
          positive: analysisResult.trustFactors.positiveFactors,
          negative: analysisResult.trustFactors.negativeFactors,
          neutral: analysisResult.trustFactors.neutralFactors,
        },
      },
      reply: reply,
    };

    logger.info(
      `Successfully analyzed Twitter user @${user.userName} with LLM`,
    );
    return result;
  } catch (error) {
    logger.error(`Error analyzing Twitter user:`, error);
    return null;
  }
}
