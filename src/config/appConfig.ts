export const APP_CONFIG = {
  appName: 'PehleShare',
  defaultMinPrice: 100,
  defaultMaxPrice: 2000,
  universeIndices: [
    {
      name: 'NIFTY 100',
      sizeCategory: 'Large Cap' as const,
      csvUrl: 'https://archives.nseindia.com/content/indices/ind_nifty100list.csv',
    },
    {
      name: 'NIFTY MIDCAP 150',
      sizeCategory: 'Mid Cap' as const,
      csvUrl: 'https://archives.nseindia.com/content/indices/ind_niftymidcap150list.csv',
    },
    {
      name: 'NIFTY SMALLCAP 250',
      sizeCategory: 'Small Cap' as const,
      csvUrl: 'https://archives.nseindia.com/content/indices/ind_niftysmallcap250list.csv',
    },
  ],
  dailyScheduleIstHour: 18,
  dailyScheduleIstMinute: 35, // After 6:30 PM IST, Mon-Fri
  disclaimer:
    'PehleShare is an educational tool. Risk levels are based on past data and are not investment advice, recommendations, or predictions. We are not a SEBI-registered investment adviser or research analyst. Please do your own research or consult a registered adviser.',
} as const;
