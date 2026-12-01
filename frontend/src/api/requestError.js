export function getRequestErrorMessage(error, fallbackMessage) {
  const message =
    typeof error?.message === "string" ? error.message.trim() : "";

  if (message.toLowerCase() === "failed to fetch") {
    return "Không kết nối được máy chủ. Vui lòng thử lại.";
  }

  return message || fallbackMessage;
}
