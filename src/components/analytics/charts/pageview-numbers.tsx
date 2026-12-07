import {
  Box,
  Grid,
  Group,
  Loader,
  Paper,
  SimpleGrid,
  Text,
} from "@mantine/core"
import { ByBotOptions } from "./by-bot-options"
import { ChartContainer } from "./container"
import { createdRange } from "./created-range"
import { Loading } from "./loading"
import { formatNumber } from "./number-format"
import { QueriesTookInfo } from "./queries-took-info"
import classes from "./StatsGrid.module.css"
import { TypeOptions } from "./type-options"
import { type ByBotChoices, useByBot } from "./use-by-bot"
import { usePageviewType } from "./use-pageview-type"
import { type QueryOptions, useSQLQuery } from "./use-query"

const ID = "pageview-numbers"
export function PageviewNumbers() {
  return (
    <ChartContainer id={ID} title="Pageview Numbers">
      <Inner />
    </ChartContainer>
  )
}

function byBotClause(byBot: ByBotChoices, isJson = true) {
  if (byBot === "both") {
    return "true"
  }
  if (isJson) {
    if (byBot === "bot") {
      return "(data->'is_bot')::boolean = true"
    }
    return "(data->'is_bot')::boolean = false"
  }
  if (byBot === "bot") {
    return "is_bot = true"
  }
  return "is_bot = false"
}

const sqlQueryUnion = (
  days: number,
  back: number,
  days2: number,
  back2: number,
  type = "pageview",
  byBot: ByBotChoices = "both",
) =>
  `
SELECT
    1 AS sort,
    count(url) AS count
FROM
    analytics
WHERE
    type='${type}'
    and ${createdRange(days, back)}
    and ${byBotClause(byBot)}
UNION
SELECT
    2 AS sort,
    count(url) AS count
FROM
    analytics
WHERE
    type='${type}'
    and ${createdRange(days2, back2)}
    and ${byBotClause(byBot)}
ORDER BY sort
`.trim()

const sqlQueryRollupUnion = (
  days = 0,
  back = 0,
  days2 = 0,
  back2 = 0,
  type = "pageview",
  byBot: ByBotChoices = "both",
) =>
  `
SELECT
    1 AS sort,
    SUM(count) AS count
FROM
    ${byBot === "both" ? "analyticsrollupsdaily" : "analyticsrollupsbybotdaily"}
WHERE
    type='${type}'
    and ${createdRange(days, back, "day")}
    and ${byBotClause(byBot, false)}
UNION
SELECT
    2 AS sort,
    SUM(count) AS count
FROM
    ${byBot === "both" ? "analyticsrollupsdaily" : "analyticsrollupsbybotdaily"}
WHERE
    type='${type}'
    and ${createdRange(days2, back2, "day")}
    and ${byBotClause(byBot, false)}
ORDER BY sort
`.trim()

const sqlQueryUsersUnion = (
  days = 0,
  back = 0,
  days2 = 0,
  back2 = 0,
  type = "pageview",
  byBot: ByBotChoices = "both",
) =>
  `
SELECT
    1 AS sort,
    COUNT(DISTINCT meta->'sid') as sessions,
    COUNT(DISTINCT meta->'uuid') as users
FROM analytics
WHERE
  type='${type}'
  and ${createdRange(days, back)}
  and ${byBotClause(byBot)}
UNION
SELECT
    2 AS sort,
    COUNT(DISTINCT meta->'sid') as sessions,
    COUNT(DISTINCT meta->'uuid') as users
FROM analytics
WHERE
  type='${type}'
  and ${createdRange(days2, back2)}
  and ${byBotClause(byBot)}
ORDER BY sort
`.trim()

const useQuery = (sql: string, options?: QueryOptions) =>
  useSQLQuery(sql, { prefix: ID, ...options })

function Inner() {
  const [type, setType] = usePageviewType(ID)
  const [byBot, setByBot] = useByBot(ID)

  const oldestPageviewCreated = useQuery(`
    select min(created) from analytics where type='${type}' `)
  const oldestCreated = oldestPageviewCreated.data?.rows[0]?.min || new Date()
  const oldestDays = Math.floor(
    (Date.now() - new Date(oldestCreated).getTime()) / (1000 * 60 * 60 * 24),
  )

  const today = useQuery(sqlQueryUnion(1, 0, 2, 1, type, byBot), {
    refresh: true,
  })

  const thisWeek = useQuery(
    sqlQueryRollupUnion(7 + 1, 1, 14 + 1, 7 + 1, type, byBot),
  )

  const thisMonth = useQuery(
    sqlQueryRollupUnion(28 + 1, 1, 28 * 2 + 1, 28 + 1, type, byBot),
  )

  const usersToday = useQuery(sqlQueryUsersUnion(1, 0, 2, 1, type, byBot), {
    refresh: true,
  })

  return (
    <div>
      <Box pos="relative" mt={25} mb={20} style={{ minHeight: 260 }}>
        <Loading visible={today.isLoading} />

        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }} mb={10}>
          {today.data && (
            <GridItem
              value={today.data.rows[0]?.count as number}
              title="Pageviews today"
              note="Last 24 hours"
              isFetching={today.isFetching}
              diffPercentage={
                (100 * (today.data.rows[0]?.count as number)) /
                  (today.data.rows[1]?.count as number) -
                100
              }
            />
          )}
          {thisWeek.data && (
            <GridItem
              value={thisWeek.data.rows[0]?.count as number}
              title="Pageviews this week"
              note="Last 7 days"
              isFetching={thisWeek.isFetching}
              diffPercentage={
                (100 * (thisWeek.data.rows[0]?.count as number)) /
                  (thisWeek.data.rows[1]?.count as number) -
                100
              }
            />
          )}
          {thisMonth.data && (
            <GridItem
              value={thisMonth.data.rows[0]?.count as number}
              title="Pageviews this month"
              note="Last 28 days"
              isFetching={thisMonth.isFetching}
              diffPercentage={
                thisMonth.data.rows[0]?.count && oldestDays > 28 * 2
                  ? (100 * (thisMonth.data.rows[0]?.count as number)) /
                      (thisMonth.data.rows[1]?.count as number) -
                    100
                  : undefined
              }
            />
          )}
        </SimpleGrid>
        <SimpleGrid cols={{ base: 1, xs: 2, md: 4 }}>
          {usersToday.data && (
            <GridItem
              value={usersToday.data.rows[0]?.users as number}
              title="Users today"
              note="Last 24 hours"
              isFetching={usersToday.isFetching}
              diffPercentage={
                (100 * (usersToday.data.rows[0]?.users as number)) /
                  (usersToday.data.rows[1]?.users as number) -
                100
              }
            />
          )}
          {usersToday.data && (
            <GridItem
              value={usersToday.data.rows[0]?.sessions as number}
              title="Sessions today"
              note="Last 24 hours"
              isFetching={usersToday.isFetching}
              diffPercentage={
                (100 * (usersToday.data.rows[0]?.sessions as number)) /
                  (usersToday.data.rows[1]?.sessions as number) -
                100
              }
            />
          )}
        </SimpleGrid>
      </Box>

      <Grid mb={30}>
        <Grid.Col span={{ base: 12, md: 6, lg: 4 }}>
          <TypeOptions value={type} onChange={setType} />
        </Grid.Col>
        <Grid.Col span={{ base: 12, md: 6, lg: 4 }}>
          <ByBotOptions value={byBot} onChange={setByBot} />
        </Grid.Col>
      </Grid>

      <QueriesTookInfo queries={[today, thisWeek, thisMonth, usersToday]} />
    </div>
  )
}

function GridItem({
  value,
  title,
  note,
  diffPercentage,
  isFetching,
}: {
  value: number
  title: string
  note?: string
  diffPercentage?: number
  isFetching?: boolean
}) {
  return (
    <Paper withBorder p="md" radius="md">
      <Text size="xs" c="dimmed" className={classes.title}>
        {title}
      </Text>
      <Group align="flex-end" gap="xs" mt={25}>
        <Text className={classes.value}>{formatNumber(value)}</Text>
        {diffPercentage !== undefined && diffPercentage !== null && (
          <Text
            c={diffPercentage > 0 ? "teal" : "red"}
            fz="sm"
            fw={500}
            className={classes.diff}
          >
            <span>{diffPercentage.toFixed(1)}%</span>
            {/* <DiffIcon size="1rem" stroke={1.5} /> */}
          </Text>
        )}
      </Group>

      <SimpleGrid cols={2}>
        {note && (
          <Text fz="xs" c="dimmed" mt={7}>
            {note}
          </Text>
        )}
        {isFetching && (
          <Text ta="right">
            <Loader size={12} />
          </Text>
        )}
      </SimpleGrid>
    </Paper>
  )
}
