
import { MarketDataProvider } from "./types";
import {
  MarketOverview,
  Quote,
  Candle,
  OptionChain,
  OptionChainRow,
  FuturesContract,
  PCRData,
  MaxPainData,
} from "@/types";

// --------------------------------------------------
// NSE AND YAHOO FINANCE RESPONSE TYPES
// --------------------------------------------------

interface NSEOptionLeg {
  lastPrice?: number;
  change?: number;
  pChange?: number;
  openInterest?: number;
  changeinOpenInterest?: number;
  totalTradedVolume?: number;
  impliedVolatility?: number;
  bidQty?: number;
  bidprice?: number;
  askQty?: number;
  askPrice?: number;
  delta?: number;
  gamma?: number;
  theta?: number;
  vega?: number;
}

interface NSEOptionRow {
  strikePrice: number;
  expiryDate: string;
  CE?: NSEOptionLeg;
  PE?: NSEOptionLeg;
}

interface NSEOptionChainResponse {
  records?: {
    expiryDates?: string[];
    data?: NSEOptionRow[];
    underlyingValue?: number;
    timestamp?: string;
  };
  filtered?: {
    data?: NSEOptionRow[];
  };
}

interface NSEIndicesResponse {
  data?: Array<{
    index: string;
    last: number;
    variation: number;
    percentChange: number;
    open: number;
    high: number;
    low: number;
    previousClose: number;
  }>;
  timestamp?: string;
}

interface YahooChartResult {
  meta?: {
    regularMarketPrice?: number;
    previousClose?: number;
    chartPreviousClose?: number;
    regularMarketTime?: number;
    regularMarketDayHigh?: number;
    regularMarketDayLow?: number;
  };
  timestamp?: number[];
  indicators?: {
    quote?: Array<{
      open?: Array<number | null>;
      high?: Array<number | null>;
      low?: Array<number | null>;
      close?: Array<number | null>;
      volume?: Array<number | null>;
    }>;
  };
}

interface YahooChartResponse {
  chart?: {
    result?: Array<YahooChartResult | null>;
    error?: unknown;
  };
}

// --------------------------------------------------
// GLOBAL NSE COOKIE CACHE
// --------------------------------------------------

let nseCookies = "";
let cookieExpiry = 0;

const NSE_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// --------------------------------------------------
// TIMESTAMP HELPERS
// --------------------------------------------------

function parseNSETimestamp(value?: string): string | undefined {
  if (!value) return undefined;

  const match = value.match(
    /^(\d{1,2})-([A-Za-z]{3})-(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})$/
  );

  if (match) {
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];

    const day = Number(match[1]);
    const month = months.findIndex(
      (m) => m.toLowerCase() === match[2].toLowerCase()
    );
    const year = Number(match[3]);
    const hour = Number(match[4]);
    const minute = Number(match[5]);
    const second = Number(match[6]);

    if (month >= 0) {
      const utc =
        Date.UTC(year, month, day, hour, minute, second) -
        330 * 60 * 1000;

      return new Date(utc).toISOString();
    }
  }

  const parsed = new Date(value);

  return Number.isFinite(parsed.getTime())
    ? parsed.toISOString()
    : undefined;
}

function timestampFromYahoo(result: YahooChartResult): string {
  const marketTime = result.meta?.regularMarketTime;

  if (typeof marketTime === "number" && Number.isFinite(marketTime)) {
    return new Date(marketTime * 1000).toISOString();
  }

  const timestamps = result.timestamp;
  const lastTimestamp = timestamps?.[timestamps.length - 1];

  if (
    typeof lastTimestamp === "number" &&
    Number.isFinite(lastTimestamp)
  ) {
    return new Date(lastTimestamp * 1000).toISOString();
  }

  return new Date().toISOString();
}

// --------------------------------------------------
// NSE COOKIE HANDLING
// --------------------------------------------------

async function getNSECookies(): Promise<string> {
  const now = Date.now();

  if (nseCookies && now < cookieExpiry) {
    return nseCookies;
  }

  try {
    const response = await fetch("https://www.nseindia.com", {
      headers: {
        "User-Agent": NSE_USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`NSE homepage returned ${response.status}`);
    }

    const headers = response.headers as Headers & {
      getSetCookie?: () => string[];
    };

    const cookies = headers.getSetCookie?.() ?? [];
    const singleCookie = response.headers.get("set-cookie");

    let cookieString = "";

    if (cookies.length > 0) {
      cookieString = cookies
        .map((cookie) => cookie.split(";")[0])
        .join("; ");
    } else if (singleCookie) {
      cookieString = singleCookie.split(";")[0];
    }

    if (cookieString) {
      nseCookies = cookieString;
      cookieExpiry = now + 5 * 60 * 1000;
    }
  } catch (error) {
    console.warn("Failed to obtain NSE cookies:", error);
  }

  return nseCookies;
}

// --------------------------------------------------
// NSE FETCH
// --------------------------------------------------

async function fetchNSE<T>(url: string): Promise<T> {
  const cookies = await getNSECookies();

  const headers: Record<string, string> = {
    "User-Agent": NSE_USER_AGENT,
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    Referer: "https://www.nseindia.com/",
    Origin: "https://www.nseindia.com",
  };

  if (cookies) {
    headers.Cookie = cookies;
  }

  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `NSE API failed: ${response.status} ${response.statusText}`
    );
  }

  return (await response.json()) as T;
}

// --------------------------------------------------
// YAHOO FINANCE FETCH
// --------------------------------------------------

async function fetchYahooChart(
  yahooSymbol: string,
  interval: string,
  range: string
): Promise<YahooChartResult> {
  const url =
    `https://query1.finance.yahoo.com/v8/finance/chart/` +
    `${encodeURIComponent(yahooSymbol)}?interval=${encodeURIComponent(interval)}` +
    `&range=${encodeURIComponent(range)}`;

  const response = await fetch(url, {
    headers: { "User-Agent": NSE_USER_AGENT },
    signal: AbortSignal.timeout(7000),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance returned ${response.status}`);
  }

  const payload = (await response.json()) as YahooChartResponse;
  const result = payload.chart?.result?.[0];

  if (!result?.meta) {
    throw new Error("Yahoo Finance returned no quote metadata");
  }

  return result;
}

// --------------------------------------------------
// NSE OPTION CHAIN PARSER
// --------------------------------------------------

function parseNSEOptionData(
  nseData: NSEOptionChainResponse,
  symbol: string,
  expiry: string,
  spotPrice: number
): OptionChainRow[] {
  const rows: OptionChainRow[] = [];

  const dataArray =
    nseData.filtered?.data ??
    nseData.records?.data ??
    [];

  const filtered = expiry
    ? dataArray.filter((item) => item.expiryDate === expiry)
    : dataArray;

  const strikeMap = new Map<
    number,
    {
      strike: number;
      CE: NSEOptionLeg | null;
      PE: NSEOptionLeg | null;
    }
  >();

  for (const item of filtered) {
    if (!strikeMap.has(item.strikePrice)) {
      strikeMap.set(item.strikePrice, {
        strike: item.strikePrice,
        CE: null,
        PE: null,
      });
    }

    const existing = strikeMap.get(item.strikePrice);

    if (!existing) continue;

    if (item.CE) existing.CE = item.CE;
    if (item.PE) existing.PE = item.PE;
  }

  for (const [strike, data] of strikeMap) {
    const ce = data.CE;
    const pe = data.PE;

    const isATM =
      spotPrice > 0 &&
      Math.abs(strike - spotPrice) / spotPrice < 0.005;

    rows.push({
      strike,
      isATM,

      call: ce
        ? {
            symbol: `${symbol}${expiry}${strike}CE`,
            strike,
            expiry,
            optionType: "CE",
            ltp: ce.lastPrice ?? 0,
            change: ce.change ?? 0,
            changePercent: ce.pChange ?? 0,
            oi: ce.openInterest ?? 0,
            changeInOi: ce.changeinOpenInterest ?? 0,
            volume: ce.totalTradedVolume ?? 0,
            iv:
              typeof ce.impliedVolatility === "number"
                ? ce.impliedVolatility / 100
                : undefined,
            bidQty: ce.bidQty ?? 0,
            bidPrice: ce.bidprice ?? 0,
            askQty: ce.askQty ?? 0,
            askPrice: ce.askPrice ?? 0,
            delta: ce.delta,
            gamma: ce.gamma,
            theta: ce.theta,
            vega: ce.vega,
          }
        : undefined,

      put: pe
        ? {
            symbol: `${symbol}${expiry}${strike}PE`,
            strike,
            expiry,
            optionType: "PE",
            ltp: pe.lastPrice ?? 0,
            change: pe.change ?? 0,
            changePercent: pe.pChange ?? 0,
            oi: pe.openInterest ?? 0,
            changeInOi: pe.changeinOpenInterest ?? 0,
            volume: pe.totalTradedVolume ?? 0,
            iv:
              typeof pe.impliedVolatility === "number"
                ? pe.impliedVolatility / 100
                : undefined,
            bidQty: pe.bidQty ?? 0,
            bidPrice: pe.bidprice ?? 0,
            askQty: pe.askQty ?? 0,
            askPrice: pe.askPrice ?? 0,
            delta: pe.delta,
            gamma: pe.gamma,
            theta: pe.theta,
            vega: pe.vega,
          }
        : undefined,
    });
  }

  return rows.sort((a, b) => a.strike - b.strike);
}

// --------------------------------------------------
// NSE MARKET DATA PROVIDER
// --------------------------------------------------

export class NSEMarketDataProvider implements MarketDataProvider {
  name = "NSEMarketDataProvider";

  private cache = new Map<
    string,
    { data: unknown; expiry: number }
  >();

  private getCached<T>(key: string): T | null {
    const item = this.cache.get(key);

    if (item && Date.now() < item.expiry) {
      return item.data as T;
    }

    this.cache.delete(key);
    return null;
  }

  private setCache<T>(
    key: string,
    data: T,
    ttlMs: number
  ): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttlMs,
    });
  }

  // ------------------------------------------------
  // INDIAN MARKET SESSION STATUS
  // ------------------------------------------------

  private getMarketStatus():
    | "OPEN"
    | "CLOSED"
    | "PRE_OPEN" {
    const parts = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());

    const getPart = (type: string) =>
      parts.find((part) => part.type === type)?.value ?? "";

    const weekday = getPart("weekday");
    const hour = Number(getPart("hour"));
    const minute = Number(getPart("minute"));

    const totalMinutes = hour * 60 + minute;

    // Regular weekly schedule only.
    // Holidays and special sessions need a trading calendar.
    if (weekday === "Sat" || weekday === "Sun") {
      return "CLOSED";
    }

    // NSE pre-open: 9:00 AM to 9:15 AM IST
    if (totalMinutes >= 540 && totalMinutes < 555) {
      return "PRE_OPEN";
    }

    // Regular equity session: 9:15 AM to 3:30 PM IST
    if (totalMinutes >= 555 && totalMinutes < 930) {
      return "OPEN";
    }

    return "CLOSED";
  }

  private getNSESource(): "LIVE" | "HISTORICAL" {
    return this.getMarketStatus() === "OPEN"
      ? "LIVE"
      : "HISTORICAL";
  }

  // ------------------------------------------------
  // MARKET OVERVIEW
  // ------------------------------------------------

  async getMarketOverview(): Promise<MarketOverview> {
    const cached =
      this.getCached<MarketOverview>("overview");

    if (cached) return cached;

    try {
      const data = await fetchNSE<NSEIndicesResponse>(
        "https://www.nseindia.com/api/allIndices"
      );

      const indicesMap: Record<string, string> = {
        "NIFTY 50": "NIFTY",
        "NIFTY BANK": "BANKNIFTY",
        "NIFTY FIN SERVICE": "FINNIFTY",
      };

      const marketStatus = this.getMarketStatus();
      const source = this.getNSESource();

      const fetchedAt = new Date().toISOString();

      const quoteTimestamp =
        parseNSETimestamp(data.timestamp) ?? fetchedAt;

      const indices: Quote[] = [];

      for (const item of data.data ?? []) {
        const symbol =
          indicesMap[item.index] ?? item.index;

        const isWantedSymbol = [
          "NIFTY",
          "BANKNIFTY",
          "FINNIFTY",
          "NIFTY IT",
          "NIFTY MIDCAP 50",
        ].includes(symbol);

        if (!isWantedSymbol && indices.length >= 4) {
          continue;
        }

        if (
          !Number.isFinite(item.last) ||
          item.last <= 0
        ) {
          continue;
        }

        indices.push({
          symbol,
          ltp: item.last,
          change: item.variation,
          changePercent: item.percentChange,
          open: item.open,
          high: item.high,
          low: item.low,
          close: item.previousClose,
          volume: 0,
          timestamp: quoteTimestamp,
          source,
        });

        if (indices.length >= 6) break;
      }

      if (indices.length === 0) {
        throw new Error("NSE returned no usable index data");
      }

      const result: MarketOverview = {
        indices,
        timestamp: quoteTimestamp,
        marketStatus,
        source,
      };

      this.setCache("overview", result, 30 * 1000);

      return result;
    } catch (error) {
      console.warn(
        "NSE overview failed; trying Yahoo Finance fallback:",
        error
      );

      const fallbackIndices =
        await this.getFallbackOverview();

      if (fallbackIndices.length === 0) {
        throw new Error(
          "NSE and Yahoo Finance did not return market overview data"
        );
      }

      const result: MarketOverview = {
        indices: fallbackIndices,
        timestamp: fallbackIndices[0].timestamp,
        marketStatus: this.getMarketStatus(),
        source: "HISTORICAL",
      };

      this.setCache("overview", result, 30 * 1000);

      return result;
    }
  }

  // ------------------------------------------------
  // YAHOO FINANCE OVERVIEW FALLBACK
  // ------------------------------------------------

  private async getFallbackOverview(): Promise<Quote[]> {
    const symbols = [
      { yahoo: "^NSEI", display: "NIFTY" },
      { yahoo: "^NSEBANK", display: "BANKNIFTY" },
      { yahoo: "RELIANCE.NS", display: "RELIANCE" },
      { yahoo: "TCS.NS", display: "TCS" },
    ];

    const results = await Promise.all(
      symbols.map(
        async (item): Promise<Quote | null> => {
          try {
            const result = await fetchYahooChart(
              item.yahoo,
              "1d",
              "5d"
            );

            const meta = result.meta;
            const quote =
              result.indicators?.quote?.[0];

            const last =
              meta?.regularMarketPrice ??
              meta?.previousClose ??
              0;

            const previousClose =
              meta?.previousClose ??
              meta?.chartPreviousClose ??
              last;

            if (
              !Number.isFinite(last) ||
              last <= 0
            ) {
              return null;
            }

            return {
              symbol: item.display,
              ltp: last,
              change: last - previousClose,
              changePercent:
                previousClose > 0
                  ? ((last - previousClose) /
                      previousClose) *
                    100
                  : 0,
              open: quote?.open?.[0] ?? last,
              high:
                meta?.regularMarketDayHigh ?? last,
              low:
                meta?.regularMarketDayLow ?? last,
              close: previousClose,
              volume: quote?.volume?.[0] ?? 0,
              timestamp: timestampFromYahoo(result),
              source: "HISTORICAL",
            };
          } catch (error) {
            console.warn(
              `Yahoo fallback failed for ${item.display}:`,
              error
            );

            return null;
          }
        }
      )
    );

    return results.filter(
      (quote): quote is Quote => quote !== null
    );
  }

  // ------------------------------------------------
  // INDIVIDUAL QUOTE
  // ------------------------------------------------

  async getQuote(symbol: string): Promise<Quote> {
    const upperSymbol = symbol.toUpperCase();

    const cached =
      this.getCached<Quote>(`quote-${upperSymbol}`);

    if (cached) return cached;

    // NSE equity endpoint for individual stocks.
    if (
      !["NIFTY", "BANKNIFTY", "FINNIFTY"].includes(
        upperSymbol
      )
    ) {
      try {
        const data = await fetchNSE<{
          priceInfo?: {
            lastPrice?: number;
            close?: number;
            change?: number;
            pChange?: number;
            open?: number;
            intraDayHighLow?: {
              max?: number;
              min?: number;
            };
            previousClose?: number;
          };
          securityWiseDP?: {
            quantityTraded?: number;
            totalTradedVolume?: number;
          };
          metadata?: {
            lastUpdateTime?: string;
          };
        }>(
          `https://www.nseindia.com/api/quote-equity?symbol=${encodeURIComponent(
            upperSymbol
          )}`
        );

        const priceInfo = data.priceInfo ?? {};

        const last =
          priceInfo.lastPrice ??
          priceInfo.close ??
          0;

        if (
          Number.isFinite(last) &&
          last > 0
        ) {
          const result: Quote = {
            symbol: upperSymbol,
            ltp: last,
            change: priceInfo.change ?? 0,
            changePercent: priceInfo.pChange ?? 0,
            open: priceInfo.open ?? last,
            high:
              priceInfo.intraDayHighLow?.max ?? last,
            low:
              priceInfo.intraDayHighLow?.min ?? last,
            close:
              priceInfo.previousClose ?? last,
            volume:
              data.securityWiseDP?.quantityTraded ?? 0,
            oi: data.securityWiseDP?.totalTradedVolume,
            timestamp:
              parseNSETimestamp(
                data.metadata?.lastUpdateTime
              ) ?? new Date().toISOString(),
            source: this.getNSESource(),
          };

          this.setCache(
            `quote-${upperSymbol}`,
            result,
            15 * 1000
          );

          return result;
        }
      } catch (error) {
        console.warn(
          `NSE quote failed for ${upperSymbol}:`,
          error
        );
      }
    }

    // Yahoo Finance fallback is not labelled NSE LIVE.
    try {
      const result = await fetchYahooChart(
        this.getYahooSymbol(upperSymbol),
        "1d",
        "5d"
      );

      const meta = result.meta!;
      const quoteData =
        result.indicators?.quote?.[0];

      const last =
        meta.regularMarketPrice ??
        meta.previousClose ??
        0;

      const previousClose =
        meta.previousClose ??
        meta.chartPreviousClose ??
        last;

      if (
        !Number.isFinite(last) ||
        last <= 0
      ) {
        throw new Error(
          "Yahoo Finance returned an invalid quote"
        );
      }

      const quote: Quote = {
        symbol: upperSymbol,
        ltp: last,
        change: last - previousClose,
        changePercent:
          previousClose > 0
            ? ((last - previousClose) /
                previousClose) *
              100
            : 0,
        open: quoteData?.open?.[0] ?? last,
        high: meta.regularMarketDayHigh ?? last,
        low: meta.regularMarketDayLow ?? last,
        close: previousClose,
        volume: quoteData?.volume?.[0] ?? 0,
        timestamp: timestampFromYahoo(result),
        source: "HISTORICAL",
      };

      this.setCache(
        `quote-${upperSymbol}`,
        quote,
        15 * 1000
      );

      return quote;
    } catch (error) {
      console.warn(
        `Yahoo quote fallback failed for ${upperSymbol}:`,
        error
      );
    }

    throw new Error(
      `No quote data available for ${upperSymbol}`
    );
  }

  // ------------------------------------------------
  // YAHOO SYMBOL MAPPING
  // ------------------------------------------------

  private getYahooSymbol(symbol: string): string {
    const map: Record<string, string> = {
      NIFTY: "^NSEI",
      BANKNIFTY: "^NSEBANK",
      FINNIFTY: "^CNXFINANCE",
      RELIANCE: "RELIANCE.NS",
      TCS: "TCS.NS",
      INFY: "INFY.NS",
      HDFCBANK: "HDFCBANK.NS",
      ICICIBANK: "ICICIBANK.NS",
    };

    return (
      map[symbol.toUpperCase()] ??
      `${symbol.toUpperCase()}.NS`
    );
  }

  // ------------------------------------------------
  // HISTORICAL CANDLES
  // ------------------------------------------------

  async getCandles(
    symbol: string,
    interval = "1d",
    from = "",
    to = ""
  ): Promise<Candle[]> {
    const cacheKey =
      `candles-${symbol}-${interval}-${from}-${to}`;

    const cached =
      this.getCached<Candle[]>(cacheKey);

    if (cached) return cached;

    const intervalMap: Record<string, string> = {
      "1m": "1m",
      "2m": "2m",
      "5m": "5m",
      "15m": "15m",
      "30m": "30m",
      "60m": "60m",
      "1h": "60m",
      "90m": "90m",
      "1d": "1d",
      "5d": "5d",
      "1wk": "1wk",
      "1mo": "1mo",
      "3mo": "3mo",
    };

    const yahooInterval =
      intervalMap[interval] ?? "1d";

    const rangeMap: Record<string, string> = {
      "1m": "7d",
      "2m": "60d",
      "5m": "60d",
      "15m": "60d",
      "30m": "60d",
      "60m": "730d",
      "90m": "60d",
      "1d": "3mo",
      "5d": "5y",
      "1wk": "5y",
      "1mo": "10y",
      "3mo": "max",
    };

    const yahooSymbol = this.getYahooSymbol(symbol);

    const url = new URL(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
        yahooSymbol
      )}`
    );

    url.searchParams.set("interval", yahooInterval);

    const fromTime = from
      ? Date.parse(from)
      : Number.NaN;

    const toTime = to
      ? Date.parse(to)
      : Number.NaN;

    if (
      Number.isFinite(fromTime) &&
      Number.isFinite(toTime) &&
      toTime > fromTime
    ) {
      url.searchParams.set(
        "period1",
        String(Math.floor(fromTime / 1000))
      );

      url.searchParams.set(
        "period2",
        String(Math.floor(toTime / 1000))
      );
    } else {
      url.searchParams.set(
        "range",
        rangeMap[yahooInterval] ?? "3mo"
      );
    }

    const response = await fetch(url, {
      headers: {
        "User-Agent": NSE_USER_AGENT,
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(
        `Yahoo historical candles returned ${response.status}`
      );
    }

    const payload =
      (await response.json()) as YahooChartResponse;

    const result = payload.chart?.result?.[0];

    if (!result) {
      throw new Error(
        `No historical candles found for ${symbol}`
      );
    }

    const timestamps = result.timestamp ?? [];
    const quote = result.indicators?.quote?.[0] ?? {};

    const opens = quote.open ?? [];
    const highs = quote.high ?? [];
    const lows = quote.low ?? [];
    const closes = quote.close ?? [];
    const volumes = quote.volume ?? [];

    const candles: Candle[] = timestamps
      .map((timestamp, index): Candle | null => {
        const close = closes[index];

        if (
          typeof close !== "number" ||
          !Number.isFinite(close)
        ) {
          return null;
        }

        return {
          timestamp: new Date(
            timestamp * 1000
          ).toISOString(),
          open: opens[index] ?? close,
          high: highs[index] ?? close,
          low: lows[index] ?? close,
          close,
          volume: volumes[index] ?? 0,
        };
      })
      .filter(
        (candle): candle is Candle =>
          candle !== null
      );

    if (candles.length === 0) {
      throw new Error(
        `No usable historical candles found for ${symbol}`
      );
    }

    this.setCache(
      cacheKey,
      candles,
      60 * 1000
    );

    return candles;
  }

  // ------------------------------------------------
  // NSE OPTION CHAIN
  // ------------------------------------------------

  async getOptionChain(
    symbol: string,
    expiry: string
  ): Promise<OptionChain> {
    const upperSymbol = symbol.toUpperCase();

    const cacheKey =
      `optionchain-${upperSymbol}-${expiry}`;

    const cached =
      this.getCached<OptionChain>(cacheKey);

    if (cached) return cached;

    const isIndex = [
      "NIFTY",
      "BANKNIFTY",
      "FINNIFTY",
    ].includes(upperSymbol);

    const url = isIndex
      ? `https://www.nseindia.com/api/option-chain-indices?symbol=${encodeURIComponent(
          upperSymbol
        )}`
      : `https://www.nseindia.com/api/option-chain-equities?symbol=${encodeURIComponent(
          upperSymbol
        )}`;

    const data =
      await fetchNSE<NSEOptionChainResponse>(url);

    const expiries =
      data.records?.expiryDates ?? [];

    if (expiries.length === 0) {
      throw new Error(
        `NSE returned no option expiries for ${upperSymbol}`
      );
    }

    const selectedExpiry =
      expiry || expiries[0];

    if (!expiries.includes(selectedExpiry)) {
      throw new Error(
        `Expiry ${selectedExpiry} is not available for ${upperSymbol}`
      );
    }

    const spotPrice =
      data.records?.underlyingValue ?? 0;

    const rows = parseNSEOptionData(
      data,
      upperSymbol,
      selectedExpiry,
      spotPrice
    );

    if (rows.length === 0) {
      throw new Error(
        `NSE returned no option-chain rows for ${upperSymbol}`
      );
    }

    const result: OptionChain = {
      symbol: upperSymbol,
      spotPrice,
      expiry: selectedExpiry,
      expiries,
      rows,
      timestamp:
        parseNSETimestamp(
          data.records?.timestamp
        ) ?? new Date().toISOString(),
      source: this.getNSESource(),
    };

    this.setCache(
      cacheKey,
      result,
      30 * 1000
    );

    return result;
  }

  // ------------------------------------------------
  // FUTURES
  // ------------------------------------------------

  async getFutures(
    symbol: string,
    expiry?: string
  ): Promise<FuturesContract[]> {
    // No verified NSE futures-contract quote endpoint
    // is implemented in this provider.
    // Never generate random values and present them as real.

    throw new Error(
      `Verified NSE futures data is unavailable for ${symbol.toUpperCase()}${
        expiry ? ` expiry ${expiry}` : ""
      }`
    );
  }

  // ------------------------------------------------
  // EXPIRIES
  // ------------------------------------------------

  async getExpiries(
    symbol: string
  ): Promise<string[]> {
    const chain = await this.getOptionChain(
      symbol,
      ""
    );

    return chain.expiries;
  }

  // ------------------------------------------------
  // PUT-CALL RATIO
  // ------------------------------------------------

  async getPCR(
    symbol: string,
    expiry: string
  ): Promise<PCRData> {
    const chain = await this.getOptionChain(
      symbol,
      expiry
    );

    let callOi = 0;
    let putOi = 0;

    for (const row of chain.rows) {
      callOi += row.call?.oi ?? 0;
      putOi += row.put?.oi ?? 0;
    }

    const pcr =
      callOi > 0 ? putOi / callOi : 0;

    return {
      symbol: symbol.toUpperCase(),
      expiry,
      callOi,
      putOi,
      pcr: Number(pcr.toFixed(3)),
      timestamp: chain.timestamp,

      // Historical PCR is not fabricated.
      // Populate this only from stored historical data.
      history: [],
    };
  }

  // ------------------------------------------------
  // MAX PAIN
  // ------------------------------------------------

  async getMaxPain(
    symbol: string,
    expiry: string
  ): Promise<MaxPainData> {
    const chain = await this.getOptionChain(
      symbol,
      expiry
    );

    const strikes = chain.rows
      .map((row) => row.strike)
      .sort((a, b) => a - b);

    if (strikes.length === 0) {
      throw new Error(
        `Cannot calculate Max Pain: no strikes for ${symbol}`
      );
    }

    let minPain = Number.POSITIVE_INFINITY;
    let maxPainStrike = strikes[0];

    const painByStrike: {
      strike: number;
      totalPain: number;
    }[] = [];

    for (const expiryStrike of strikes) {
      let totalPain = 0;

      for (const row of chain.rows) {
        if (
          row.call &&
          expiryStrike > row.strike
        ) {
          totalPain +=
            (expiryStrike - row.strike) *
            row.call.oi;
        }

        if (
          row.put &&
          expiryStrike < row.strike
        ) {
          totalPain +=
            (row.strike - expiryStrike) *
            row.put.oi;
        }
      }

      painByStrike.push({
        strike: expiryStrike,
        totalPain,
      });

      if (totalPain < minPain) {
        minPain = totalPain;
        maxPainStrike = expiryStrike;
      }
    }

    return {
      symbol: symbol.toUpperCase(),
      expiry,
      maxPainStrike,
      totalPainByStrike: painByStrike,
      timestamp: chain.timestamp,
    };
  }
}
