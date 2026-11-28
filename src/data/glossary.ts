export type TermKey =
  | 'nse'
  | 'nifty500'
  | 'eod'
  | 'adjustedClose'
  | 'volatility'
  | 'liquidity'
  | 'marketCap'
  | 'delivery'
  | 'brokerage'
  | 'stt'
  | 'exchangeCharge'
  | 'sebiFee'
  | 'stampDuty'
  | 'gst'
  | 'dpCharge'
  | 'breakEven'
  | 'diversification'
  | 'etf';

export interface GlossaryEntry {
  key: TermKey;
  term: string;
  shortDefinition: string;
  example?: string;
}

export const GLOSSARY_TERMS: Record<TermKey, GlossaryEntry> = {
  nse: {
    key: 'nse',
    term: 'NSE (National Stock Exchange)',
    shortDefinition:
      'India’s largest stock exchange where shares of listed companies are traded electronically.',
  },
  nifty500: {
    key: 'nifty500',
    term: 'NIFTY 500',
    shortDefinition:
      'An index of the top 500 NSE-listed companies by market value and trading activity. Filtering to NIFTY 500 removes tiny, thinly traded penny stocks.',
  },
  eod: {
    key: 'eod',
    term: 'End-of-Day (EOD) Price',
    shortDefinition:
      'The official closing price published by NSE after the market closes at 3:30 PM IST. PehleShare uses EOD data, not live intraday ticks.',
  },
  adjustedClose: {
    key: 'adjustedClose',
    term: 'Adjusted Close Price',
    shortDefinition:
      'Historical closing price updated to account for stock splits and bonus shares so 1-year charts and volatility stay accurate.',
    example: 'If a ₹1,000 share splits 1-for-2 into ₹500 shares, past prices are halved to avoid a fake 50% drop on the chart.',
  },
  volatility: {
    key: 'volatility',
    term: 'Volatility',
    shortDefinition:
      'How widely a stock’s price swings up and down over a year. Higher volatility means sharper daily moves in either direction.',
    example: '20% volatility means calmer price swings than 48% volatility.',
  },
  liquidity: {
    key: 'liquidity',
    term: 'Liquidity',
    shortDefinition:
      'How much money changes hands in a stock each day. High liquidity means you can exit your shares quickly near the displayed price.',
  },
  marketCap: {
    key: 'marketCap',
    term: 'Market Capitalisation',
    shortDefinition:
      'Total market value of a company = Share Price × Total Number of Shares. A ₹200 share can belong to a much larger company than a ₹1,500 share.',
  },
  delivery: {
    key: 'delivery',
    term: 'Delivery Order',
    shortDefinition:
      'Purchasing shares and holding them in your Demat account beyond one day. Intraday trading (closing the same day) carries much higher risk for beginners.',
  },
  brokerage: {
    key: 'brokerage',
    term: 'Brokerage',
    shortDefinition:
      'The service fee charged by your stockbroker app (like Zerodha or Groww) to execute an order. Many apps charge ₹0 for equity delivery.',
  },
  stt: {
    key: 'stt',
    term: 'STT (Securities Transaction Tax)',
    shortDefinition:
      'A central government tax of 0.1% collected on both entry and exit when you hold equity delivery shares.',
  },
  exchangeCharge: {
    key: 'exchangeCharge',
    term: 'NSE Exchange Charge',
    shortDefinition:
      'A small infrastructure fee (~0.00297%) charged by NSE for matching and clearing your order.',
  },
  sebiFee: {
    key: 'sebiFee',
    term: 'SEBI Turnover Fee',
    shortDefinition:
      'A regulatory fee of ₹10 per ₹1 crore (0.0001%) paid to SEBI, India’s stock market regulator.',
  },
  stampDuty: {
    key: 'stampDuty',
    term: 'Stamp Duty',
    shortDefinition:
      'A state government levy of 0.015% charged only when you acquire delivery shares (not when exiting).',
  },
  gst: {
    key: 'gst',
    term: 'GST (18%)',
    shortDefinition:
      'Goods & Services Tax charged at 18% on brokerage, NSE exchange charge, and SEBI fee (not on STT or stamp duty).',
  },
  dpCharge: {
    key: 'dpCharge',
    term: 'DP (Depository) Charge',
    shortDefinition:
      'A flat fee (~₹15.93 including GST) charged per stock per day when shares leave your Demat account on exit. Because it is flat, it hits small orders hardest.',
    example: 'On a ₹400 exit, ₹15.93 alone equals ~4% of your value!',
  },
  breakEven: {
    key: 'breakEven',
    term: 'Break-even Price',
    shortDefinition:
      'The exit price your stock must reach so that the money left in your bank equals what you originally spent, after all entry and exit charges.',
  },
  diversification: {
    key: 'diversification',
    term: 'Diversification',
    shortDefinition:
      'Spreading your budget across multiple companies and sectors instead of putting everything into a single stock.',
  },
  etf: {
    key: 'etf',
    term: 'ETF / Index Fund',
    shortDefinition:
      'A single fund that holds all stocks in an index (like NIFTY 50) in small proportions, giving instant diversification with one small purchase.',
  },
};

export interface LearnArticle {
  id: string;
  title: string;
  tag: string;
  readTime: string;
  summary: string;
  keyTakeaway: string;
  details: string[];
}

export const LEARN_ARTICLES: LearnArticle[] = [
  {
    id: 'price-vs-value',
    title: 'Share Price vs. Company Value: Why a ₹100 Stock Is Not "Cheaper" Than ₹1,500',
    tag: 'Core Concept',
    readTime: '2 min read',
    summary:
      'Beginners often assume a ₹120 stock is cheaper than a ₹1,500 stock. In reality, share price alone tells you nothing about a company’s size or worth.',
    keyTakeaway: 'Company Value (Market Cap) = Share Price × Total Shares Issued.',
    details: [
      'Imagine two identical pizzas worth ₹600 each. Pizza A is cut into 6 slices (₹100/slice) and Pizza B is cut into 2 slices (₹300/slice). Pizza A is not cheaper—it just has more slices.',
      'Similarly, a company with 500 crore shares trading at ₹150 has a Market Cap of ₹75,000 crore, while a smaller company with 5 crore shares at ₹1,500 has a Market Cap of ₹7,500 crore.',
      'That is why PehleShare classifies companies by index membership (Large, Mid, Small Cap) rather than treating lower share prices as "cheap".',
    ],
  },
  {
    id: 'market-cap',
    title: 'Market Cap: Large Cap, Mid Cap & Small Cap Explained',
    tag: 'Company Size',
    readTime: '2 min read',
    summary:
      'NSE groups the top 500 listed companies into three size tiers so you can understand how established a business is.',
    keyTakeaway: 'NIFTY 100 = Large Cap · NIFTY Midcap 150 = Mid Cap · NIFTY Smallcap 250 = Small Cap.',
    details: [
      'Large Cap (Top 100): Household names with decades of operating history and high daily trading volumes. Their prices still fluctuate, though usually less sharply than smaller firms.',
      'Mid Cap (Ranks 101–250): Growing businesses that are well established in specific industries, with moderate price swings.',
      'Small Cap (Ranks 251–500): Smaller or newer businesses whose revenues and share prices can move much more sharply in both directions.',
    ],
  },
  {
    id: 'volatility-liquidity',
    title: 'Volatility & Liquidity: The Two Numbers Behind Every Risk Label',
    tag: 'Risk Literacy',
    readTime: '3 min read',
    summary:
      'Risk in stock markets is not just whether a company succeeds—it is also how violently the price moves and how easily you can exit.',
    keyTakeaway: 'Lower volatility + higher liquidity = smoother price behaviour and easier exits.',
    details: [
      'Volatility measures how much a stock’s daily returns bounce around over 12 months. A 45% annualised volatility stock can easily swing ±10% in a single week.',
      'Liquidity measures daily traded value (price × shares traded). Stocks trading ₹15 crore+ daily let small investors exit immediately without big price gaps.',
      'Remember: Past volatility and liquidity never guarantee future stability.',
    ],
  },
  {
    id: 'charges-stt-dp',
    title: 'Hidden Charges: Why a ₹400 Share Really Costs More Than ₹400',
    tag: 'True Cost',
    readTime: '3 min read',
    summary:
      'Even with "zero brokerage" apps, government taxes and depository fees apply on every order—and fixed fees hurt tiny orders most.',
    keyTakeaway: 'The flat ~₹15.93 DP charge on exit makes 1-share orders disproportionately expensive.',
    details: [
      'When acquiring shares (Delivery): You pay STT (0.1%), Stamp Duty (0.015%), NSE exchange charge (0.00297%), SEBI fee, plus 18% GST on exchange/SEBI fees.',
      'When exiting shares: You pay STT (0.1%) again, exchange/SEBI fees, GST, PLUS a flat Depository (DP) charge of roughly ₹15.93 (₹13.50 + GST) per stock sold.',
      'If you exit 1 share worth ₹400, ₹15.93 + taxes means ~₹17 goes to charges (~4.25%). That is why PehleShare warns you whenever charges exceed 2%!',
    ],
  },
  {
    id: 'diversification-etf',
    title: 'Diversification & ETFs: Not Putting Every Rupee in One Basket',
    tag: 'Portfolio Basics',
    readTime: '2 min read',
    summary:
      'Holding just one company exposes 100% of your money to that single firm’s setbacks. Spreading across sectors or index ETFs lowers single-stock surprise.',
    keyTakeaway: 'Even with ₹3,000, holding 2–3 different sectors or a broad index ETF reduces single-company concentration.',
    details: [
      'If a single sector faces a bad quarter—such as higher fuel costs for airlines or regulatory changes for banks—multiple companies in that sector often drop together.',
      'An Index ETF (Exchange Traded Fund) lets you own a tiny slice of 50 or 500 companies in one trade, often for under ₹300 per unit.',
      'PehleShare’s Budget Mode highlights how your rupee budget splits across shares and warns when fixed exit fees take too big a slice.',
    ],
  },
  {
    id: 'demat-account',
    title: 'How Demat Accounts Work in India (Age 18+ or Minor via Guardian)',
    tag: 'Getting Started',
    readTime: '2 min read',
    summary:
      'Before holding any NSE share, you need a Demat (Dematerialised) account linked to a Trading account and your bank account.',
    keyTakeaway: 'Age 18+ requires PAN, Aadhaar, and bank proof; students under 18 can only hold a guardian-operated minor Demat.',
    details: [
      'A Demat account (held with CDSL or NSDL through a SEBI-registered broker) stores your shares digitally, just like a bank account stores money.',
      'If you are 18 or older: You can open an account online with PAN card, Aadhaar (linked to mobile for e-KYC), a bank account, and a cancelled cheque or statement.',
      'If you are under 18: Indian rules allow a Minor Demat account operated by a parent or legal guardian for delivery holding only (no intraday or derivatives).',
    ],
  },
];
