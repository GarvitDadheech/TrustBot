/**
 * Twitter webhook payload structure
 */
export interface TwitterWebhookPayload {
  tweets: TwitterTweet[];
  rule_id: string;
  rule_tag: string;
  rule_value: string;
  event_type: string;
  timestamp: number;
}

/**
 * Twitter tweet data
 */
export interface TwitterTweet {
  type: string;
  id: string;
  url: string;
  twitterUrl: string;
  text: string;
  source: string;
  retweetCount: number;
  replyCount: number;
  likeCount: number;
  quoteCount: number;
  viewCount: number;
  createdAt: string;
  lang: string;
  bookmarkCount: number;
  isReply: boolean;
  inReplyToId?: string;
  conversationId: string;
  inReplyToUserId?: string;
  inReplyToUsername?: string;
  author: TwitterUser;
  extendedEntities: Record<string, unknown>;
  card: any;
  place: Record<string, unknown>;
  entities: {
    user_mentions?: {
      id_str: string;
      indices: number[];
      name: string;
      screen_name: string;
    }[];
  };
  quoted_tweet: TwitterTweet | null;
  retweeted_tweet: TwitterTweet | null;
}

/**
 * Twitter user data
 */
export interface TwitterUser {
  type: string;
  userName: string;
  url: string;
  twitterUrl?: string;
  id: string;
  name: string;
  isVerified?: boolean;
  isBlueVerified: boolean;
  verifiedType: string | null;
  profilePicture: string;
  coverPicture: string;
  description: string;
  location: string;
  followers: number;
  following: number;
  status?: string;
  canDm: boolean;
  canMediaTag?: boolean;
  createdAt: string;
  entities: {
    description: {
      urls: {
        display_url?: string;
        expanded_url?: string;
        indices?: number[];
        url?: string;
      }[];
      user_mentions?: {
        id_str: string;
        indices: number[];
        name: string;
        screen_name: string;
      }[];
    };
    url?: {
      urls?: {
        display_url?: string;
        expanded_url?: string;
        indices?: number[];
        url?: string;
      }[];
    };
  };
  fastFollowersCount?: number;
  favouritesCount: number;
  hasCustomTimelines: boolean;
  isTranslator: boolean;
  mediaCount: number;
  statusesCount: number;
  withheldInCountries: string[];
  affiliatesHighlightedLabel: Record<string, unknown>;
  possiblySensitive: boolean;
  pinnedTweetIds: string[];
  isAutomated: boolean;
  automatedBy: string | null;
  profile_bio?: {
    description: string;
    entities: {
      description: {
        user_mentions?: {
          id_str: string;
          indices: number[];
          name: string;
          screen_name: string;
        }[];
        urls?: {
          display_url: string;
          expanded_url: string;
          indices: number[];
          url: string;
        }[];
      };
      url?: {
        urls?: {
          display_url: string;
          expanded_url: string;
          indices: number[];
          url: string;
        }[];
      };
    };
  };
  unavailable?: boolean;
  message?: string;
  unavailableReason?: string;
}

/**
 * Twitter API response format
 */
export interface TwitterApiResponse<T> {
  data: T;
  status: string;
  msg: string;
}

/**
 * User analysis result
 */
export interface UserAnalysisResult {
  userName: string;
  name: string;
  accountAge: {
    days: number;
    humanReadable: string;
  };
  followerRatio: number;
  hasRedFlags: boolean;
  trustScore: number;
  trustedFollowers: {
    count: number;
    accounts: string[];
  };
  verificationStatus: string;
  analysisFactors: {
    factor: string;
    impact: "positive" | "negative" | "neutral";
    description: string;
  }[];
  verdict: string;
  tweetContent?: {
    mainTopics: string[];
    topicDistribution: Record<string, number>;
    commonHashtags: string[];
    summary: string;
  };
  engagementMetrics?: {
    averageLikes: number;
    averageRetweets: number;
    averageReplies: number;
    averageViews?: number;
  };
  sentiment?: {
    primary: string;
    description: string;
  };
}

/**
 * Type for OpenRouter API response
 */
export interface OpenRouterResponse {
  id: string;
  model: string;
  created: number;
  choices: {
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

/**
 * Type definitions for the Twitter API response when fetching tweets
 */
export interface TwitterTweetResponse {
  status: string;
  code: number;
  msg: string;
  data: {
    pin_tweet: any;
    tweets: {
      id: string;
      text: string;
      createdAt: string;
      retweetCount: number;
      replyCount: number;
      likeCount: number;
      viewCount?: number;
      entities?: {
        hashtags?: {
          text: string;
        }[];
        mentions?: {
          username: string;
          id?: string;
        }[];
      };
      isReply: boolean;
      author: {
        userName: string;
      };
    }[];
  };
  has_next_page: boolean;
  next_cursor: string;
}

/**
 * Type for tweet topics analysis result
 */
export interface TweetTopicsAnalysis {
  mainTopics: string[];
  topicDistribution: Record<string, number>;
  commonHashtags: string[];
  engagementByTopic: Record<
    string,
    {
      averageLikes: number;
      averageRetweets: number;
      tweetCount: number;
    }
  >;
  summary: string;
  overallEngagement: {
    averageLikes: number;
    averageRetweets: number;
    averageReplies: number;
    averageViews?: number;
  };
  sentiment: {
    primary: string;
    description: string;
  };
  trustAnalysis?: {
    score: number;
    verdict: string;
    factors: {
      positive: string[];
      negative: string[];
      neutral: string[];
    };
  };
  reply?: string; // Twitter reply text
}

/**
 * Interface for the Twitter analysis request data
 */
export interface TwitterAnalysisData {
  username: string;
  userBio: string;
  tweets: Array<{
    text: string;
    likeCount: number;
    retweetCount: number;
    replyCount: number;
    viewCount?: number;
  }>;
  accountAge: {
    days: number;
    humanReadable: string;
  };
  followerRatio: number;
  followers: number;
  following: number;
  trustedFollowers: string[];
}

/**
 * Interface for the OpenAI/LLM response
 */
export interface TwitterAnalysisResponse {
  mainTopics: string[];
  topicDistribution: Record<string, number>;
  summary: string;
  persona: string;
  sentiment: string;
  trustFactors: {
    positiveFactors: string[];
    negativeFactors: string[];
    neutralFactors: string[];
  };
  trustScore: number;
  verdict: string;
  reply: string; // Twitter reply text
}
