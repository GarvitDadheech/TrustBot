jest.mock("axios", () => ({
  request: jest.fn(),
  isAxiosError: (error) => error.isAxiosError === true,
}));
jest.mock("dotenv", () => ({ config: jest.fn() }));
jest.mock("../src/services/twitterAnalysisService", () => ({}));
jest.mock("../src/utils/logger", () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));

const axios = require("axios");
const { logger } = require("../src/utils/logger");
const { fetchUserLastTweets } = require("../src/services/tweetContentAnalyzer");

const originalEnv = process.env;

beforeEach(() => {
  process.env = { ...originalEnv, TWITTER_API_KEY: "test-read-key" };
  delete process.env.TWITTER_API_URL;
});

afterEach(() => {
  process.env = originalEnv;
  jest.clearAllMocks();
});

test("reads one page from the configured base and filters before limiting", async () => {
  process.env.TWITTER_API_URL = "https://read.example/v1/";
  const posts = Array.from({ length: 21 }, (_, id) => ({ id: String(id) }));
  axios.request.mockResolvedValueOnce({
    data: {
      status: "success",
      data: { tweets: [{ isReply: true }, ...posts] },
      has_next_page: true,
      next_cursor: "another-page",
    },
  });
  expect(await fetchUserLastTweets("alice")).toEqual(posts.slice(0, 20));
  expect(axios.request).toHaveBeenCalledTimes(1);
  expect(axios.request).toHaveBeenCalledWith({
    method: "GET",
    url: "https://read.example/v1/twitter/user/last_tweets",
    headers: { "X-API-Key": "test-read-key" },
    params: { userName: "alice", count: 20 },
    maxRedirects: 0,
  });
});

test("keeps the original default and does not log request headers on 410", async () => {
  axios.request.mockRejectedValueOnce({
    isAxiosError: true,
    response: { status: 410 },
    config: { headers: { "X-API-Key": "test-read-key" } },
  });
  await expect(fetchUserLastTweets("alice")).resolves.toBeNull();
  expect(axios.request).toHaveBeenCalledTimes(1);
  expect(axios.request.mock.calls[0][0].url).toBe(
    "https://api.twitterapi.io/twitter/user/last_tweets",
  );
  const logs = JSON.stringify(logger.error.mock.calls);
  expect(logs).toContain("410");
  expect(logs).not.toContain("test-read-key");
});

test("does not send a request without the read key", async () => {
  delete process.env.TWITTER_API_KEY;
  await expect(fetchUserLastTweets("alice")).resolves.toBeNull();
  expect(axios.request).not.toHaveBeenCalled();
});
