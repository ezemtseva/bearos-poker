import { auth } from "@/lib/auth"

// Accounts with a permanent line color on the score chart: account id → index in LINE_COLORS (components/ScoreChart.tsx).
// Ids, not emails: this repository is public.
const ACCOUNT_CHART_COLORS: Record<string, number> = {
  "3e389dcc-57d6-4be4-b32d-34efe8550bd6": 0, // red
  "59521741-5f04-4f6a-b1e0-ca2296352352": 1, // blue
  "2f7e9ba6-5f70-4467-95d5-2c37ef1ee9eb": 2, // green
}

// Permanent color of the signed-in account that makes the request, if it has one
export async function getAccountChartColor(): Promise<number | undefined> {
  try {
    const session = await auth()
    return session?.user?.id ? ACCOUNT_CHART_COLORS[session.user.id] : undefined
  } catch (error) {
    // A color must never keep anyone from joining a game
    console.error("Error reading the account's chart color:", error)
    return undefined
  }
}
