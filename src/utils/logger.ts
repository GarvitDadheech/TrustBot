/**
 * Logger utility for consistent logging across the application
 */
export const logger = {
  /**
   * Log info message
   * @param message Message to log
   * @param data Optional data to include
   */
  info: (message: string, data?: any) => {
    console.log(`[INFO] ${message}`, data ? data : "");
  },

  /**
   * Log warning message
   * @param message Message to log
   * @param data Optional data to include
   */
  warn: (message: string, data?: any) => {
    console.warn(`[WARNING] ${message}`, data ? data : "");
  },

  /**
   * Log error message
   * @param message Message to log
   * @param error Optional error to include
   */
  error: (message: string, error?: any) => {
    console.error(`[ERROR] ${message}`, error ? error : "");
  },

  /**
   * Log debug message (only in development)
   * @param message Message to log
   * @param data Optional data to include
   */
  debug: (message: string, data?: any) => {
    if (process.env.NODE_ENV === "development") {
      console.debug(`[DEBUG] ${message}`, data ? data : "");
    }
  },

  /**
   * Log analysis-related message
   * @param message Message to log
   * @param data Optional data to include
   */
  analysis: (message: string, data?: any) => {
    console.log(`[ANALYSIS] ${message}`, data ? data : "");
  },
};
