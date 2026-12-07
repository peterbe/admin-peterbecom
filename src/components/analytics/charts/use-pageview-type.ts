import { useLocalStorage } from "@mantine/hooks"

import type { PageViewType } from "../types"

export function usePageviewType(
  view: string,
  defaultValue: PageViewType = "pageview",
): [PageViewType, (value: PageViewType) => void] {
  const [type, setType] = useLocalStorage<PageViewType>({
    key: `analytics:pageview-type:${view}`,
    defaultValue: `${defaultValue}`,
  })
  return [type ? type : `${defaultValue}`, setType]
}
