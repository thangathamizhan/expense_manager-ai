
const MAX_ATTEMPTS = 3;
const BASE_DELAY_MS = 1000;
const MAX_DELAY_MS = 5000;

export const isRetryableError = (error) => {
  const retryableStatuses = [408, 429, 500, 502, 503, 504];
  const statuses = [
    error?.status,
    error?.statusCode,
    error?.code,
    error?.error?.status,
    error?.error?.statusCode,
    error?.error?.code,
    error?.response?.status,
    error?.response?.statusCode,
    error?.response?.data?.error?.status,
    error?.response?.data?.error?.statusCode,
    error?.cause?.status,
    error?.cause?.statusCode,
    error?.cause?.code
  ];

  if (statuses.some((status) => retryableStatuses.includes(Number(status)))) {
    return true;
  }

  const codes = statuses.map((status) => String(status || "").toUpperCase());
  if (codes.some((code) =>
    ["DEADLINE_EXCEEDED", "RESOURCE_EXHAUSTED", "INTERNAL", "UNAVAILABLE"].includes(code)
  )) {
    return true;
  }

  const message = String(error?.message || "").toLowerCase();

  return [
    "econnreset",
    "etimedout",
    "econnrefused",
    "eai_again",
    "network error",
    "fetch failed",
    "socket hang up"
  ].some((keyword) => message.includes(keyword));
};

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const generateWithRetry = async (generateFunction, label = "Gemini API") => {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await generateFunction();
    } catch (error) {
      const shouldRetry =
        isRetryableError(error) && attempt < MAX_ATTEMPTS;

      if (!shouldRetry) {
        console.error(`${label} failed on attempt ${attempt}:`, error.message);
        throw error;
      }

      const exponentialDelay = Math.min(
        BASE_DELAY_MS * 2 ** (attempt - 1),
        MAX_DELAY_MS
      );

      const jitter = Math.floor(Math.random() * 500);
      const waitTime = exponentialDelay + jitter;

      console.warn(
        `${label} temporary failure. Retrying attempt ${attempt + 1}/${MAX_ATTEMPTS} in ${waitTime}ms`
      );

      await delay(waitTime);
    }
  }
};
