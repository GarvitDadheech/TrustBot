import crypto from "crypto";
import axios from "axios";
import OAuth from "oauth-1.0a";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Get credentials from environment variables
const TWITTER_CONSUMER_KEY = process.env.TWITTER_CONSUMER_KEY || "";
const TWITTER_CONSUMER_SECRET = process.env.TWITTER_CONSUMER_SECRET || "";
const TWITTER_OAUTH_TOKEN = process.env.TWITTER_OAUTH_TOKEN || "";
const TWITTER_OAUTH_TOKEN_SECRET = process.env.TWITTER_OAUTH_TOKEN_SECRET || "";

// Initialize OAuth
const oauth = new OAuth({
  consumer: { key: TWITTER_CONSUMER_KEY, secret: TWITTER_CONSUMER_SECRET },
  signature_method: "HMAC-SHA1",
  hash_function: (baseString: string, key: string) =>
    crypto.createHmac("sha1", key).update(baseString).digest("base64"),
});

/**
 * Verify OAuth tokens by calling the Twitter API
 */
async function verifyTokens(): Promise<void> {
  console.log("Verifying Twitter OAuth tokens...");

  // Check if tokens are set
  if (!TWITTER_CONSUMER_KEY || !TWITTER_CONSUMER_SECRET) {
    console.error(
      "Error: TWITTER_CONSUMER_KEY and TWITTER_CONSUMER_SECRET must be set in .env file",
    );
    process.exit(1);
  }

  if (!TWITTER_OAUTH_TOKEN || !TWITTER_OAUTH_TOKEN_SECRET) {
    console.error(
      "Error: TWITTER_OAUTH_TOKEN and TWITTER_OAUTH_TOKEN_SECRET must be set in .env file",
    );
    console.log('Tip: Run "npm run generate-tokens" to generate these tokens');
    process.exit(1);
  }

  try {
    // Set up token
    const token = {
      key: TWITTER_OAUTH_TOKEN,
      secret: TWITTER_OAUTH_TOKEN_SECRET,
    };

    // Prepare for API call to verify credentials
    const url = "https://api.twitter.com/2/users/me";
    const authHeader = oauth.toHeader(
      oauth.authorize({ url, method: "GET" }, token),
    );

    // Make API call
    const response = await axios.get(url, {
      headers: {
        Authorization: authHeader["Authorization"],
      },
    });

    // Check if we got a valid response
    if (response.status === 200 && response.data && response.data.data) {
      console.log("OAuth tokens are valid!");
      console.log(
        `Authenticated as: @${response.data.data.username} (${response.data.data.name})`,
      );
      console.log(`User ID: ${response.data.data.id}`);
      process.exit(0);
    } else {
      console.error("Error: Received unexpected response from Twitter API");
      console.error(response.data);
      process.exit(1);
    }
  } catch (error: any) {
    console.error("Error: Failed to verify tokens");

    if (error.response) {
      // The request was made and the server responded with a status code outside the 2xx range
      console.error(`Status: ${error.response.status}`);
      console.error("Response:", error.response.data);

      if (error.response.status === 401) {
        console.log(
          'Tip: Your tokens may be invalid or expired. Run "npm run generate-tokens" to generate new tokens',
        );
      }
    } else if (error.request) {
      // The request was made but no response was received
      console.error("No response received from Twitter API");
    } else {
      // Something happened in setting up the request
      console.error("Error:", error.message);
    }

    process.exit(1);
  }
}

// Run the verification
verifyTokens();
