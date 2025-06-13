import axios from "axios";
import { logger } from "../utils/logger";

// Environment variables
const TWITTER_API_URL =
  process.env.TWITTER_API_URL || "https://api.twitterapi.io";
const TWITTER_API_KEY = process.env.TWITTER_API_KEY || "";

/**
 * Response type for Twitter followers API
 */
interface FollowersResponse {
  followers: {
    userName: string;
    name: string;
    isBlueVerified: boolean;
    profilePicture: string;
    description: string;
    followers: number;
    following: number;
    createdAt: string;
  }[];
  status: string;
  message: string;
}

/**
 * Get a list of followers for a Twitter user
 * @param username Username to get followers for
 * @returns Array of follower usernames
 */
export async function getFollowersList(username: string): Promise<string[]> {
  try {
    logger.info(`Fetching followers for ${username}`);

    const allFollowers: string[] = [];
    let cursor = "";
    let hasMorePages = true;
    let pageCount = 0;
    const MAX_PAGES = 5; // Limit to 1000 followers (5 pages * 200 followers)

    // Paginate through followers until we reach the end or our limit
    while (hasMorePages && pageCount < MAX_PAGES) {
      const followers = await fetchFollowersPage(username, cursor);

      if (!followers || followers.length === 0) {
        hasMorePages = false;
      } else {
        // Extract usernames and add to our list
        const usernames = followers.map((follower) => follower.userName);
        allFollowers.push(...usernames);

        // If we got fewer than 200 followers, we've reached the end
        if (followers.length < 200) {
          hasMorePages = false;
        } else {
          // Use the last follower's username as the cursor for the next page
          cursor = followers[followers.length - 1].userName;
          pageCount++;
        }
      }
    }

    logger.info(`Retrieved ${allFollowers.length} followers for ${username}`);
    return allFollowers;
  } catch (error) {
    logger.error(`Error fetching followers for ${username}:`, error);
    return [];
  }
}

/**
 * Fetch a single page of followers from the Twitter API
 * @param username Username to fetch followers for
 * @param cursor Pagination cursor
 * @returns Array of follower objects
 */
async function fetchFollowersPage(username: string, cursor: string = "") {
  try {
    const options = {
      method: "GET",
      url: `${TWITTER_API_URL}/twitter/user/followers`,
      params: {
        userName: username,
        cursor: cursor,
        pageSize: 200,
      },
      headers: {
        "X-API-Key": TWITTER_API_KEY,
      },
    };

    const response = await axios.request<FollowersResponse>(options);

    if (
      response.data &&
      response.data.status === "success" &&
      response.data.followers
    ) {
      return response.data.followers;
    }

    logger.warn(`Failed to get followers for ${username}:`, response.data);
    return null;
  } catch (error) {
    logger.error(
      `Error in API call to fetch followers for ${username}:`,
      error,
    );
    return null;
  }
}

/**
 * Check if a user is followed by another user
 * @param targetUsername Username to check if they're followed by source
 * @param sourceUsername Username to check if they follow target
 * @returns Whether source follows target
 */
export async function isFollowedBy(
  targetUsername: string,
  sourceUsername: string,
): Promise<boolean> {
  try {
    // Get the followers of the target user
    const targetFollowers = await getFollowersList(targetUsername);

    // Check if the source username is in the list of followers
    return targetFollowers.some(
      (follower) => follower.toLowerCase() === sourceUsername.toLowerCase(),
    );
  } catch (error) {
    logger.error(
      `Error checking follow relationship between ${sourceUsername} and ${targetUsername}:`,
      error,
    );
    return false;
  }
}
