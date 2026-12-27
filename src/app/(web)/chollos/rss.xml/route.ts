import { dealsFeed } from "@/lib/feed";
import { getDeals } from "@/lib/repository";

export async function GET() {
  return new Response(dealsFeed((await getDeals()).slice(0, 50)), { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
