import { useCallback, useEffect, useState } from "react";

export const DEFAULT_AI_COOLDOWN_SECONDS = 120;

export const getRetryAfterSeconds = (error, fallback = DEFAULT_AI_COOLDOWN_SECONDS) => {
  const header = error?.response?.headers?.["retry-after"];
  const parsedHeader = Number(header);
  if (Number.isFinite(parsedHeader) && parsedHeader >= 0) {
    return Math.ceil(parsedHeader);
  }

  const dateHeader = error?.response?.headers?.["retry-after"];
  if (typeof dateHeader === "string" && Number.isNaN(Number(dateHeader))) {
    const delay = (Date.parse(dateHeader) - Date.now()) / 1000;
    if (Number.isFinite(delay) && delay >= 0) return Math.ceil(delay);
  }

  return fallback;
};

export const getAiRateLimitMessage = (error) => {
  if (error?.response?.status !== 429) return null;
  return error.response?.data?.message ||
    "Too many AI requests. Please wait before trying again.";
};

export const useAiCooldown = () => {
  const [retryAt, setRetryAt] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (!retryAt) return undefined;

    const update = () => {
      const remaining = Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
      setRemainingSeconds(remaining);
      if (remaining === 0) setRetryAt(0);
    };

    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [retryAt]);

  const startCooldown = useCallback((seconds) => {
    const safeSeconds = Math.max(1, Number(seconds) || DEFAULT_AI_COOLDOWN_SECONDS);
    setRemainingSeconds(safeSeconds);
    setRetryAt(Date.now() + safeSeconds * 1000);
  }, []);

  return { remainingSeconds, startCooldown };
};
