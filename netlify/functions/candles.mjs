export default async (req) => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
    "Cache-Control": "public, max-age=120"
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers });
  }

  const reqUrl = new URL(req.url);
  let symbol = (reqUrl.searchParams.get("symbol") || "TATASTEEL.NS").trim().toUpperCase();
  const interval = reqUrl.searchParams.get("interval") || "1d";
  const range = reqUrl.searchParams.get("range") || "1y";

  symbol = symbol.replace(/^NSE:\s*/i, "").replace(/^BSE:\s*/i, "");
  if (!symbol.includes(".") && !symbol.includes("-") && !symbol.startsWith("^")) {
    symbol = `${symbol}.NS`;
  }

  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${encodeURIComponent(interval)}&range=${encodeURIComponent(range)}`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" }
    });

    if (!res.ok) {
      return new Response(
        JSON.stringify({ error: `Yahoo Finance returned ${res.status} for ${symbol}` }),
        { status: res.status, headers }
      );
    }

    const data = await res.json();
    const result = data?.chart?.result?.[0];
    if (!result || !result.timestamp) {
      return new Response(
        JSON.stringify({ error: `No candle data found for ${symbol}` }),
        { status: 404, headers }
      );
    }

    const timestamps = result.timestamp;
    const quote = result.indicators.quote[0];
    const candles = [];

    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open[i], h = quote.high[i], l = quote.low[i], c = quote.close[i], v = quote.volume[i] || 0;
      if (o == null || h == null || l == null || c == null) continue;
      candles.push({
        time: new Date(timestamps[i] * 1000).toISOString().split("T")[0],
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        volume: Math.round(v)
      });
    }

    return new Response(JSON.stringify(candles), { status: 200, headers });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), { status: 500, headers });
  }
};
