import crypto from "crypto";
import fs from "fs";
import path from "path";
import readline from "readline";
import axios from "axios";
import OAuth from "oauth-1.0a";
import dotenv from "dotenv";
import { parse as parseQueryString } from "querystring";

// Load environment variables
dotenv.config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Get consumer keys from environment variables or use defaults for testing
const CONSUMER_KEY = process.env.TWITTER_CONSUMER_KEY || "";
const CONSUMER_SECRET = process.env.TWITTER_CONSUMER_SECRET || "";

if (!CONSUMER_KEY || !CONSUMER_SECRET) {
  console.error(
    "Error: TWITTER_CONSUMER_KEY and TWITTER_CONSUMER_SECRET must be set in .env file",
  );
  process.exit(1);
}

// OAuth endpoints
const REQUEST_TOKEN_URL =
  "https://api.twitter.com/oauth/request_token?oauth_callback=oob&x_auth_access_type=write";
const AUTHORIZE_URL = "https://api.twitter.com/oauth/authorize";
const ACCESS_TOKEN_URL = "https://api.twitter.com/oauth/access_token";

// Path to store tokens
const TOKENS_PATH = path.join(process.cwd(), ".twitter_tokens.json");

// Initialize OAuth
const oauth = new OAuth({
  consumer: { key: CONSUMER_KEY, secret: CONSUMER_SECRET },
  signature_method: "HMAC-SHA1",
  hash_function: (baseString: string, key: string) =>
    crypto.createHmac("sha1", key).update(baseString).digest("base64"),
});

/**
 * Prompt user for input
 * @param prompt Text to display to user
 * @returns User input
 */
function input(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => resolve(answer));
  });
}

/**
 * Request OAuth token from Twitter
 * @returns OAuth token response
 */
async function requestToken(): Promise<any> {
  try {
    const authHeader = oauth.toHeader(
      oauth.authorize({ url: REQUEST_TOKEN_URL, method: "POST" }),
    );

    const response = await axios.post(
      REQUEST_TOKEN_URL,
      {},
      {
        headers: {
          Authorization: authHeader["Authorization"],
        },
      },
    );

    return parseQueryString(response.data);
  } catch (error) {
    console.error('Error requesting token:', error);
    throw error;
  }
}

/**
 * Exchange request token for access token
 * @param requestToken OAuth request token
 * @param verifier PIN from Twitter
 * @returns Access token response
 */
async function accessToken(requestToken: any, verifier: string): Promise<any> {
  try {
    const url = `${ACCESS_TOKEN_URL}?oauth_verifier=${verifier}&oauth_token=${requestToken.oauth_token}`;

    const response = await axios.post(url);
    return parseQueryString(response.data);
  } catch (error) {
    console.error("Error getting access token:", error);
    throw error;
  }
}

/**
 * Get stored tokens if they exist
 * @returns Stored tokens or null
 */
function getStoredTokens(): any {
  if (fs.existsSync(TOKENS_PATH)) {
    const data = fs.readFileSync(TOKENS_PATH, "utf8");
    return JSON.parse(data);
  }
  return null;
}

/**
 * Store tokens to file
 * @param tokens OAuth tokens
 */
function storeTokens(tokens: any): void {
  fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2));
  console.log("Tokens saved to .twitter_tokens.json");
}

/**
 * Update .env file with token values
 * @param tokens OAuth tokens
 */
function updateEnvFile(tokens: any): void {
  try {
    // Read current .env file
    const envPath = path.join(process.cwd(), ".env");
    let envContent = "";

    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, "utf8");
    }

    // Replace or add token values
    const tokenRegex = {
      TWITTER_OAUTH_TOKEN: /^TWITTER_OAUTH_TOKEN=.*/m,
      TWITTER_OAUTH_TOKEN_SECRET: /^TWITTER_OAUTH_TOKEN_SECRET=.*/m,
    };

    const newValues = {
      TWITTER_OAUTH_TOKEN: `TWITTER_OAUTH_TOKEN=${tokens.oauth_token}`,
      TWITTER_OAUTH_TOKEN_SECRET: `TWITTER_OAUTH_TOKEN_SECRET=${tokens.oauth_token_secret}`,
    };

    // Update each value in the .env file
    for (const [key, regex] of Object.entries(tokenRegex)) {
      const envKey = key as keyof typeof newValues;
      if (regex.test(envContent)) {
        // Replace existing value
        envContent = envContent.replace(regex, newValues[envKey]);
      } else {
        // Add new value
        envContent += `\n${newValues[envKey]}`;
      }
    }

    // Write updated content back to .env file
    fs.writeFileSync(envPath, envContent);
    console.log("Updated .env file with new tokens");
  } catch (error) {
    console.error("Error updating .env file:", error);
  }
}

/**
 * Verify tokens by making a test API call
 * @param tokens OAuth tokens
 * @returns Whether tokens are valid
 */
async function verifyTokens(tokens: any): Promise<boolean> {
  try {
    const token = {
      key: tokens.oauth_token,
      secret: tokens.oauth_token_secret,
    };

    const url = "https://api.twitter.com/2/users/me";

    const authHeader = oauth.toHeader(
      oauth.authorize({ url, method: "GET" }, token),
    );

    await axios.get(url, {
      headers: {
        Authorization: authHeader["Authorization"],
      },
    });

    return true;
  } catch (error) {
    console.error("Error verifying tokens:", error);
    return false;
  }
}

/**
 * Main function to generate OAuth tokens
 */
async function generateTokens(): Promise<void> {
  try {
    console.log("Twitter OAuth Token Generator");
    console.log("===============================");

    // Check for existing tokens
    let tokens = getStoredTokens();
    let forceNewTokens = false;

    if (tokens) {
      console.log("Found existing tokens.");
      const useExisting = await input("Use existing tokens? (y/n): ");

      if (useExisting.toLowerCase() === "y") {
        console.log("Verifying existing tokens...");
        const isValid = await verifyTokens(tokens);

        if (isValid) {
          console.log("Existing tokens are valid.");
          updateEnvFile(tokens);
          rl.close();
          return;
        } else {
          console.log("Existing tokens are invalid. Generating new ones.");
          forceNewTokens = true;
        }
      } else {
        forceNewTokens = true;
      }
    }

    if (!tokens || forceNewTokens) {
      // Request a new token
      console.log("Requesting OAuth token from Twitter...");
      const oAuthRequestToken = await requestToken();

      // Generate authorization URL and prompt for PIN
      const authUrl = `${AUTHORIZE_URL}?oauth_token=${oAuthRequestToken.oauth_token}`;
      console.log(
        `\nAuthorize this app by visiting this URL in your browser:\n${authUrl}\n`,
      );

      const pin = await input("Enter the PIN from Twitter: ");

      if (!pin || pin.trim() === "") {
        throw new Error("PIN is required");
      }

      // Exchange PIN for access token
      console.log("Exchanging PIN for access token...");
      tokens = await accessToken(oAuthRequestToken, pin.trim());

      // Store tokens
      storeTokens(tokens);

      // Update .env file
      updateEnvFile(tokens);

      console.log("\nOAuth tokens successfully generated!");
      console.log(`OAuth Token: ${tokens.oauth_token}`);
      console.log(`OAuth Token Secret: ${tokens.oauth_token_secret}`);
    }

    rl.close();
  } catch (error) {
    console.error("Error generating tokens:", error);
    rl.close();
    process.exit(1);
  }
}

// Start the token generation process
generateTokens();
