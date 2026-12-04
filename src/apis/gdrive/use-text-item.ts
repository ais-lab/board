import { displayItemKeys } from "@/constants/query-key-factory"
import { useQuery, UseQueryOptions } from "@tanstack/react-query"

import { BaseDisplayItem } from "@/types/models"
import { duration } from "@/lib/utils/duration"

import { fetchDriveFileText } from "./client"

interface GetTextItemParams {
  displayItem: BaseDisplayItem
}

const getTextItem = (
  { displayItem }: GetTextItemParams,
  signal?: AbortSignal
) => fetchDriveFileText(displayItem.id, signal)

type UseTextItemtQueryOptions = Omit<
  UseQueryOptions<string, Error>,
  "queryKey" | "queryFn"
> &
  GetTextItemParams

export const useTextItem = (options: UseTextItemtQueryOptions) => {
  const { displayItem, ...rest } = options
  return useQuery({
    queryKey: displayItemKeys.text(displayItem.id, displayItem.modifiedTime),
    queryFn: ({ signal }) => getTextItem({ displayItem }, signal),
    // Only an edit changes the contents, and an edit changes the key.
    staleTime: Infinity,
    // After a failed fetch, try again now and then instead of never.
    refetchInterval: (query) =>
      query.state.status === "error" ? duration.minutes(2) : false,
    ...rest,
  })
}
