/**
 * Format account age in days to a human-readable string
 * @param days Total number of days
 * @returns Human-readable age string (e.g., "2 years, 3 months" or "5 days")
 */
export function formatAccountAge(days: number): string {
  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  const remainingDays = days % 30;

  if (years > 0) {
    return `${years} year${years !== 1 ? "s" : ""}${
      months > 0 ? `, ${months} month${months !== 1 ? "s" : ""}` : ""
    }`;
  } else if (months > 0) {
    return `${months} month${months !== 1 ? "s" : ""}${
      remainingDays > 0
        ? `, ${remainingDays} day${remainingDays !== 1 ? "s" : ""}`
        : ""
    }`;
  } else {
    return `${remainingDays} day${remainingDays !== 1 ? "s" : ""}`;
  }
}

/**
 * Get account age information from creation date
 * @param createdAt Account creation date
 * @returns Object with days and human-readable format
 */
export function getAccountAge(createdAt: string | Date): {
  days: number;
  humanReadable: string;
} {
  const accountCreatedDate = new Date(createdAt);
  const currentDate = new Date();
  const accountAgeDays = Math.floor(
    (currentDate.getTime() - accountCreatedDate.getTime()) /
      (1000 * 60 * 60 * 24),
  );

  return {
    days: accountAgeDays,
    humanReadable: formatAccountAge(accountAgeDays),
  };
}

/**
 * Calculate and format follower to following ratio
 * @param followers Number of followers
 * @param following Number of accounts being followed
 * @param decimals Number of decimal places (default: 2)
 * @returns Formatted ratio as string
 */
export function formatFollowerRatio(
  followers: number,
  following: number,
  decimals: number = 2,
): string {
  // Prevent division by zero
  const ratio = following > 0 ? followers / following : followers;
  return ratio.toFixed(decimals);
}

/**
 * Get follower ratio information
 * @param followers Number of followers
 * @param following Number of accounts being followed
 * @returns Follower ratio
 */
export function getFollowerRatio(followers: number, following: number): number {
  return following > 0 ? followers / following : followers;
}

/**
 * Format a user description to ensure it doesn't exceed a maximum length
 * @param description The user description/bio
 * @param maxLength Maximum allowed length (default: 30)
 * @returns Formatted description
 */
export function formatUserDescription(
  description: string | null | undefined,
  maxLength: number = 30,
): string {
  if (!description) {
    return "No bio";
  }

  if (description.length <= maxLength) {
    return description;
  }

  return description.substring(0, maxLength - 3) + "...";
}

/**
 * Intelligently truncate a Twitter reply to fit within the character limit
 * @param reply The original reply
 * @param maxLength Maximum allowed length (default: 280)
 * @returns Truncated reply
 */
export function truncateTwitterReply(
  reply: string,
  maxLength: number = 280,
): string {
  if (reply.length <= maxLength) {
    return reply;
  }

  // Split the reply into lines
  const lines = reply.split("\n");

  // Find the "Info:" or "Bio:" line index
  const infoLineIndex = lines.findIndex(
    (line) => line.startsWith("Info:") || line.startsWith("Bio:"),
  );

  if (infoLineIndex !== -1) {
    // Extract the info content
    const infoLine = lines[infoLineIndex];
    const infoPrefix = infoLine.startsWith("Info:") ? "Info: " : "Bio: ";

    // Shorten or remove the Info line
    lines[infoLineIndex] = infoPrefix + "...";

    // Rejoin and check if still too long
    const modifiedReply = lines.join("\n");
    if (modifiedReply.length <= maxLength) {
      return modifiedReply;
    }
  }

  // If still too long or no Info line found, use standard truncation
  return reply.substring(0, maxLength - 3) + "...";
}
