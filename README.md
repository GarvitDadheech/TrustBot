# TrustBot - Project RugGuard

A Twitter bot that analyzes account trustworthiness on request. When someone replies to a tweet with "@projectrugguard riddle me this", the bot will analyze the original tweet author's account and provide a trustworthiness report.

## Features

- **Automated Trustworthiness Analysis**: Analyzes Twitter accounts and generates a trust score.
- **Webhook-Based Triggers**: Listens for specific phrase "riddle me this" in replies mentioning the bot.
- **Advanced Account Analysis**: Evaluates multiple factors including:
  - Account age
  - Follower/following ratio
  - Profile completeness
  - Trusted network connections
  - Verification status
- **Tweet Content Analysis**: Examines recent tweets to determine main topics and interests.
  - Identifies crypto/Solana related content
  - Analyzes topic distribution
  - Extracts common hashtags
  - Produces content summary
- **Trusted Accounts Network**: Cross-checks if the target account is followed by known trusted accounts.
- **AI-Powered Analysis**: Uses LLM models (via OpenRouter) for accurate content analysis.

## Project Structure

```
trustbot/
├── src/
│   ├── controllers/      # Request handlers
│   ├── scripts/          # Utility scripts
│   ├── services/         # Business logic
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   ├── trustedAccounts.ts # List of trusted accounts
│   └── index.ts          # Application entry point
├── .env.example          # Example environment variables
├── package.json          # Project dependencies
├── tsconfig.json         # TypeScript configuration
└── README.md             # Project documentation
```

## Prerequisites

- Node.js (v16 or later)
- Twitter API credentials (v2)
- Twitter Developer Account with OAuth 1.0a setup
- OpenRouter API key (for LLM-powered tweet analysis)

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/yourusername/trustbot.git
   cd trustbot
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Create a `.env` file based on `.env.example`:

   ```bash
   cp .env.example .env
   ```

4. Update the `.env` file with your Twitter API credentials and OpenRouter API key.

## Configuration

### Environment Variables

- `PORT`: Server port (default: 3000)
- `TWITTER_API_KEY`: Read key issued by the service at `TWITTER_API_URL`
- `TWITTER_API_URL`: Trusted HTTPS base URL for profile, follower and recent tweet reads
- `TWITTER_CONSUMER_KEY`: Twitter consumer key for OAuth
- `TWITTER_CONSUMER_SECRET`: Twitter consumer secret for OAuth
- `TWITTER_OAUTH_TOKEN`: Twitter OAuth token
- `TWITTER_OAUTH_TOKEN_SECRET`: Twitter OAuth token secret
- `BOT_USERNAME`: Your bot's username (default: projectrugguard)
- `OPENROUTER_API_KEY`: OpenRouter API key for LLM-powered analysis

### Read API and incoming events

[TwitterAPI.io](https://twitterapi.io/) has shut down (HTTP 410). Set the read
URL and its matching key together before restarting. Do not reuse a key from
another service. The topic analyzer reads one page of `/twitter/user/last_tweets`
and keeps up to 20 non-replies. A provider may bill for the entire page.

The read URL does not configure incoming events. The old filter rule setup is
unavailable. A separate event source must deliver the expected mention payload
to `/api/v1/webhook/twitter`. Sending replies still uses Twitter OAuth.

### Twitter API Setup

1. Create a Twitter Developer account at [developer.twitter.com](https://developer.twitter.com/).
2. Create a new project and app.
3. Enable OAuth 1.0a for your app.
4. Set the required permissions (read/write).
5. Add your consumer key and secret to the `.env` file.

### Generating OAuth Tokens

The bot requires OAuth tokens to interact with Twitter. Follow these steps to generate them:

1. Ensure your `.env` file contains your Twitter consumer key and secret:

   ```
   TWITTER_CONSUMER_KEY=your_consumer_key
   TWITTER_CONSUMER_SECRET=your_consumer_secret
   ```

2. Run the token generation script:

   ```bash
   npm run generate-tokens
   ```

3. The script will:

   - Check for existing tokens in `.twitter_tokens.json`
   - If found, ask if you want to use them or generate new ones
   - If generating new tokens, provide a URL to authorize the app
   - Open the URL in your browser and authorize the app
   - Enter the PIN provided by Twitter when prompted
   - Save the tokens to `.twitter_tokens.json` and update your `.env` file

4. Verify your tokens are working correctly:
   ```bash
   npm run verify-tokens
   ```
   This will confirm your tokens are valid and show which Twitter account they are associated with.

### Trusted Accounts

The list of trusted accounts is defined in `src/trustedAccounts.ts`. The bot considers an account more trustworthy if it's followed by accounts from this list. The current implementation follows the trust list specified in the Project RugGuard requirements.

## Usage

### Development

Run the bot in development mode:

```bash
npm run dev
```

### Production

Build and run the bot in production:

```bash
npm run build
npm start
```

## Technical Approach

### Architecture

Our approach focuses on modularity, reliability, and accurate analysis:

1. **Webhook Controller**: Handles incoming webhook events from Twitter.

   - Validates webhook signatures
   - Filters for the trigger phrase "riddle me this"
   - Extracts the original tweet author for analysis

2. **Analysis Pipeline**:

   - **Account Analysis**: Evaluates basic account metrics (age, follower ratio, etc.)
   - **Trusted Network Analysis**: Checks if the account is followed by trusted accounts
   - **Tweet Content Analysis**: Analyzes recent tweets using LLM

3. **LLM Integration**:

   - Uses OpenRouter to access LLAMA model
   - Sends structured prompts with account data and tweets
   - Receives comprehensive analysis in JSON format

4. **Reply Generation**:
   - Creates concise, informative replies within Twitter's character limit
   - Formats key metrics in an easy-to-read format
   - Includes trust score and verdict

### Key Components

#### Twitter API Integration

We use both the official Twitter API (via OAuth) and the TwitterAPI.io service to:

- Post replies
- Fetch user information
- Get follower lists
- Retrieve recent tweets

#### Language Model Analysis

Rather than relying on simple keyword matching or basic heuristics, we leverage advanced language models to:

- Understand tweet content context
- Identify topics discussed
- Assess overall sentiment
- Evaluate trustworthiness factors

#### Trust Evaluation System

Our trust evaluation considers multiple weighted factors:

- Account age (older accounts generally more trustworthy)
- Follower/following ratio (high ratio indicates influence)
- Trusted followers (accounts followed by trusted entities)
- Content analysis (topics discussed, sentiment, etc.)

## Webhook Configuration

To receive webhook events from Twitter, you need to:

1. Set up a publicly accessible endpoint (using Ngrok or a deployed server).
2. Register your webhook URL with Twitter.
3. Subscribe to user activities.

## How It Works

1. A Twitter user replies to a tweet with "@projectrugguard riddle me this".
2. The webhook endpoint receives the event from Twitter.
3. The bot identifies that the trigger phrase was used.
4. It extracts the original tweet author's username.
5. The bot analyzes the account using multiple factors.
6. It fetches and analyzes the author's recent tweets to identify main topics.
7. It checks if the account is followed by trusted accounts.
8. A trust score is calculated and a report is generated.
9. The bot posts the report as a reply to the triggering tweet.

## Replit Deployment

This project is designed to be easily deployed on Replit:

1. Import the GitHub repository to Replit
2. Set up the environment variables in the Replit Secrets tab
3. Run the following command to start the bot:
   ```bash
   npm start
   ```

## Disclaimer

This bot provides an automated analysis based on predefined factors. Always do your own research before making any decisions based on the bot's analysis.
