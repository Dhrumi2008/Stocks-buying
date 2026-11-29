// Neutral list of SEBI-registered Indian stockbrokers for educational reference only.
// Keep this list strictly alphabetical with plain official homepages (no referral codes or tracking params).

export interface BrokerDirectoryEntry {
  id: string;
  name: string;
  officialUrl: string;
}

export const SEBI_INVESTOR_URL = 'https://investor.sebi.gov.in/';

const UNSORTED_BROKERS: BrokerDirectoryEntry[] = [
  {
    id: 'angel-one',
    name: 'Angel One',
    officialUrl: 'https://www.angelone.in/',
  },
  {
    id: 'groww',
    name: 'Groww',
    officialUrl: 'https://groww.in/',
  },
  {
    id: 'upstox',
    name: 'Upstox',
    officialUrl: 'https://upstox.com/',
  },
  {
    id: 'zerodha',
    name: 'Zerodha',
    officialUrl: 'https://zerodha.com/',
  },
];

export const BROKERS_LIST: BrokerDirectoryEntry[] = [...UNSORTED_BROKERS].sort((a, b) =>
  a.name.localeCompare(b.name),
);
