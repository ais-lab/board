import { displayItemKeys } from "@/constants/query-key-factory"
import { useQuery, UseQueryOptions } from "@tanstack/react-query"

import { BaseDisplayItem, CountdownEvent } from "@/types/models"
import { duration } from "@/lib/utils/duration"

import { fetchDriveFileJson } from "./client"

interface GetCountDownEventParams {
  displayItem: BaseDisplayItem
}

export const getCountDownEvent = (
  { displayItem }: GetCountDownEventParams,
  signal?: AbortSignal
) => fetchDriveFileJson<CountdownEvent>(displayItem.id, signal)

type CountdownEventQueryOptions = Omit<
  UseQueryOptions<CountdownEvent, Error>,
  "queryKey" | "queryFn"
> &
  GetCountDownEventParams

export const useCountDownEvent = (options: CountdownEventQueryOptions) => {
  const { displayItem, ...rest } = options
  return useQuery({
    queryKey: displayItemKeys.event(displayItem.id, displayItem.modifiedTime),
    queryFn: ({ signal }) => getCountDownEvent({ displayItem }, signal),
    // Only an edit changes the contents, and an edit changes the key.
    staleTime: Infinity,
    // After a failed fetch, try again now and then instead of never.
    refetchInterval: (query) =>
      query.state.status === "error" ? duration.minutes(2) : false,
    ...rest,
  })
}
