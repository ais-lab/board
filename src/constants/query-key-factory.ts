export const displayItemKeys = {
  displayItems: ["displayItems"],
  all: () => [...displayItemKeys.displayItems],
  // The edit time is part of the key, so an edited file is fetched again and
  // an unchanged one never is.
  event: (fileId: string, modifiedTime = "") =>
    [...displayItemKeys.displayItems, "event", fileId, modifiedTime] as const,
  text: (fileId: string, modifiedTime = "") =>
    [...displayItemKeys.displayItems, "text", fileId, modifiedTime] as const,
} as const
