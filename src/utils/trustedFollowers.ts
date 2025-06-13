import { TRUSTED_ACCOUNTS } from "../trustedAccounts";

/**
 * Check if the given username is in the trusted accounts list
 * @param username Username to check
 * @returns Whether the username is trusted
 */
export function isTrustedAccount(username: string): boolean {
  return TRUSTED_ACCOUNTS.some(
    (trustedAccount: string) =>
      trustedAccount.toLowerCase() === username.toLowerCase(),
  );
}

/**
 * Get trusted accounts that follow a specific user
 * @param followedBy Array of usernames that follow the target user
 * @returns Array of trusted accounts that follow the target user
 */
export function getTrustedFollowers(followedBy: string[]): string[] {
  return followedBy.filter((username) => isTrustedAccount(username));
}

/**
 * Check if a user is followed by enough trusted accounts to be considered reliable
 * @param trustedFollowersCount Number of trusted accounts following the user
 * @param threshold Minimum number of trusted accounts required (default: 2)
 * @returns Whether the user meets the trusted followers threshold
 */
export function meetsTrustedFollowersThreshold(
  trustedFollowersCount: number,
  threshold = 2,
): boolean {
  return trustedFollowersCount >= threshold;
}
