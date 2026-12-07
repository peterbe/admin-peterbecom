import { Box, SegmentedControl } from "@mantine/core"
import type { PageViewType } from "../types"

type Props = {
  value: PageViewType
  onChange: (type: PageViewType) => void
}

export function TypeOptions({ value, onChange }: Props) {
  const options: { label: string; value: PageViewType }[] = [
    { label: "Pageview", value: "pageview" },
    { label: "Chiveproxy Pageview", value: "chiveproxy-pageview" },
  ]
  return (
    <Box>
      <SegmentedControl
        value={value}
        onChange={onChange}
        withItemsBorders={false}
        transitionDuration={300}
        transitionTimingFunction="linear"
        data={options}
      />
    </Box>
  )
}
