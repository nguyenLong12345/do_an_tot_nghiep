/**
 * Safely extracts human-readable error message from backend API responses or JS errors.
 * Handles both string and array messages returned by NestJS class-validator.
 */
export const getErrorMessage = (
  error: unknown,
  fallbackMessage = 'Đã xảy ra lỗi, vui lòng thử lại',
): string => {
  if (!error) return fallbackMessage;

  const err = error as {
    response?: {
      data?: {
        message?: string | string[];
        error?: string;
      };
    };
    message?: string;
  };

  const serverMsg = err.response?.data?.message;

  if (Array.isArray(serverMsg)) {
    const validMsgs = serverMsg.filter((m) => typeof m === 'string' && m.trim().length > 0);
    if (validMsgs.length > 0) {
      return validMsgs.join(', ');
    }
  }

  if (typeof serverMsg === 'string' && serverMsg.trim().length > 0) {
    return serverMsg.trim();
  }

  if (typeof err.message === 'string' && err.message.trim().length > 0) {
    return err.message.trim();
  }

  return fallbackMessage;
};
