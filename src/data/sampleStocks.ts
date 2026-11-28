import type { SizeCategory } from '../config/riskConfig.ts';
import { evaluateStockRisk } from '../lib/riskEngine.ts';
import type {
  BhavcopyEntry,
  MarketDataMetadata,
  MarketDataProvider,
  PriceBar,
  StockWithHistory,
  UniverseConstituent,
} from './provider.ts';

interface SeedStockSpec {
  symbol: string;
  name: string;
  sector: string;
  sizeCategory: SizeCategory;
  indexMembership: string;
  targetClose: number;
  dailyVolTargetPct: number; // ~annualised volatility target
  avgDailyCrores: number; // ~3M daily turnover in Crores
  driftAnnual: number;
  about: string;
  splitInfo?: {
    dayOffsetFromEnd: number;
    ratio: number;
    note: string;
  };
}

const SEED_STOCKS: SeedStockSpec[] = [
  // === LARGE CAP (NIFTY 100) ===
  {
    symbol: 'ITC',
    name: 'ITC Limited',
    sector: 'FMCG',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 474.5,
    dailyVolTargetPct: 17.5,
    avgDailyCrores: 640,
    driftAnnual: 0.08,
    about:
      'ITC Limited is an Indian conglomerate operating across fast-moving consumer goods, packaged foods, hotels, paperboards, and agribusiness. Its consumer brands reach households across urban and rural India through an extensive distribution network.',
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 812.3,
    dailyVolTargetPct: 22.8,
    avgDailyCrores: 1120,
    driftAnnual: 0.11,
    about:
      'State Bank of India is the country’s largest public-sector bank by assets and branch network. It provides retail banking, corporate loans, treasury services, and digital payments across India and select overseas markets.',
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1748.6,
    dailyVolTargetPct: 18.2,
    avgDailyCrores: 1850,
    driftAnnual: 0.09,
    about:
      'HDFC Bank is a major private-sector bank serving retail, corporate, and rural customers across India. Its operations span savings accounts, personal and home loans, credit cards, and digital banking platforms.',
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1296.4,
    dailyVolTargetPct: 19.4,
    avgDailyCrores: 1420,
    driftAnnual: 0.14,
    about:
      'ICICI Bank is a private-sector banking institution offering retail and corporate financial services across India. Alongside core lending and deposits, the group has subsidiaries in insurance, asset management, and broking.',
  },
  {
    symbol: 'AXISBANK',
    name: 'Axis Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1142.8,
    dailyVolTargetPct: 23.1,
    avgDailyCrores: 880,
    driftAnnual: 0.07,
    about:
      'Axis Bank is a private-sector bank focused on retail lending, small business finance, and corporate banking services. It operates branches, ATMs, and mobile banking channels throughout India.',
  },
  {
    symbol: 'KOTAKBANK',
    name: 'Kotak Mahindra Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1765.0,
    dailyVolTargetPct: 20.5,
    avgDailyCrores: 790,
    driftAnnual: 0.04,
    about:
      'Kotak Mahindra Bank is a diversified financial services institution providing commercial banking, wealth management, and consumer credit. It serves salaried individuals, enterprises, and institutional clients across India.',
  },
  {
    symbol: 'INFY',
    name: 'Infosys Limited',
    sector: 'IT Services',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1862.2,
    dailyVolTargetPct: 21.8,
    avgDailyCrores: 1180,
    driftAnnual: 0.12,
    about:
      'Infosys is a global technology services and consulting company headquartered in Bengaluru. It builds enterprise software, cloud migrations, and digital infrastructure for clients primarily in North America, Europe, and India.',
  },
  {
    symbol: 'WIPRO',
    name: 'Wipro Limited',
    sector: 'IT Services',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 289.4,
    dailyVolTargetPct: 23.6,
    avgDailyCrores: 460,
    driftAnnual: 0.09,
    splitInfo: {
      dayOffsetFromEnd: 62,
      ratio: 2,
      note: 'Adjusted for 1:1 bonus share issue (prices prior to ex-date scaled by 0.5 for continuity).',
    },
    about:
      'Wipro Limited provides information technology consulting, business process services, and software engineering to global enterprises. Its revenue comes from cloud transformation, cybersecurity, and application maintenance.',
  },
  {
    symbol: 'HCLTECH',
    name: 'HCL Technologies Limited',
    sector: 'IT Services',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1894.5,
    dailyVolTargetPct: 22.4,
    avgDailyCrores: 670,
    driftAnnual: 0.15,
    about:
      'HCL Technologies is an Indian IT services and engineering firm delivering digital infrastructure, ER&D, and enterprise software products worldwide. It serves manufacturing, financial, and healthcare clients.',
  },
  {
    symbol: 'TECHM',
    name: 'Tech Mahindra Limited',
    sector: 'IT Services',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1684.7,
    dailyVolTargetPct: 24.1,
    avgDailyCrores: 420,
    driftAnnual: 0.13,
    about:
      'Tech Mahindra offers IT consulting, telecom network engineering, and digital business services as part of the Mahindra Group. A large share of its projects supports telecom operators and global manufacturers.',
  },
  {
    symbol: 'NTPC',
    name: 'NTPC Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 368.8,
    dailyVolTargetPct: 22.9,
    avgDailyCrores: 540,
    driftAnnual: 0.14,
    about:
      'NTPC is India’s largest power generation utility, operating coal, gas, hydro, and expanding solar and wind power plants. It supplies electricity primarily to state distribution utilities under long-term agreements.',
  },
  {
    symbol: 'POWERGRID',
    name: 'Power Grid Corporation of India',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 326.4,
    dailyVolTargetPct: 21.4,
    avgDailyCrores: 480,
    driftAnnual: 0.12,
    about:
      'Power Grid Corporation operates India’s high-voltage interstate electricity transmission network. It earns regulated tariffs by maintaining transmission lines and substations that move power across regions.',
  },
  {
    symbol: 'COALINDIA',
    name: 'Coal India Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 418.9,
    dailyVolTargetPct: 26.2,
    avgDailyCrores: 495,
    driftAnnual: 0.08,
    about:
      'Coal India is a state-owned coal mining company that accounts for the majority of domestic coal output. Its production primarily supplies thermal power stations, steel makers, and cement manufacturers.',
  },
  {
    symbol: 'ONGC',
    name: 'Oil and Natural Gas Corporation',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 256.3,
    dailyVolTargetPct: 27.8,
    avgDailyCrores: 510,
    driftAnnual: 0.05,
    about:
      'ONGC is India’s largest crude oil and natural gas exploration and production enterprise. It operates onshore and offshore fields and holds interests in downstream refining through subsidiary companies.',
  },
  {
    symbol: 'IOC',
    name: 'Indian Oil Corporation Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 138.6,
    dailyVolTargetPct: 26.9,
    avgDailyCrores: 360,
    driftAnnual: 0.03,
    about:
      'Indian Oil Corporation is a public-sector refining and fuel marketing company operating refineries, pipelines, and thousands of retail petrol stations across India.',
  },
  {
    symbol: 'BPCL',
    name: 'Bharat Petroleum Corporation',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 294.2,
    dailyVolTargetPct: 28.4,
    avgDailyCrores: 390,
    driftAnnual: 0.06,
    about:
      'Bharat Petroleum refines crude oil and distributes petrol, diesel, LPG, and aviation fuel through a nationwide retail and pipeline network.',
  },
  {
    symbol: 'TATASTEEL',
    name: 'Tata Steel Limited',
    sector: 'Metals & Mining',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 146.8,
    dailyVolTargetPct: 29.5,
    avgDailyCrores: 580,
    driftAnnual: 0.04,
    about:
      'Tata Steel manufactures flat and long steel products used in automobiles, construction, and industrial engineering. It operates integrated steelmaking plants in India alongside European operations.',
  },
  {
    symbol: 'HINDALCO',
    name: 'Hindalco Industries Limited',
    sector: 'Metals & Mining',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 648.5,
    dailyVolTargetPct: 28.1,
    avgDailyCrores: 430,
    driftAnnual: 0.11,
    about:
      'Hindalco Industries is an Aditya Birla Group metals producer specializing in aluminium and copper. Through its subsidiary Novelis, it also produces rolled aluminium sheets for beverage cans and vehicles.',
  },
  {
    symbol: 'JSWSTEEL',
    name: 'JSW Steel Limited',
    sector: 'Metals & Mining',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 964.2,
    dailyVolTargetPct: 24.4,
    avgDailyCrores: 340,
    driftAnnual: 0.09,
    about:
      'JSW Steel is one of India’s largest private-sector steel producers, manufacturing coated steel, sheets, and bars for infrastructure, housing, and automotive factories.',
  },
  {
    symbol: 'TATAPOWER',
    name: 'Tata Power Company Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 412.7,
    dailyVolTargetPct: 27.6,
    avgDailyCrores: 440,
    driftAnnual: 0.1,
    about:
      'Tata Power generates, transmits, and distributes electricity across conventional and renewable sources, including rooftop solar installations and electric vehicle charging stations.',
  },
  {
    symbol: 'BEL',
    name: 'Bharat Electronics Limited',
    sector: 'Capital Goods',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 304.9,
    dailyVolTargetPct: 30.2,
    avgDailyCrores: 690,
    driftAnnual: 0.18,
    about:
      'Bharat Electronics is a public-sector aerospace and defence electronics manufacturer. It supplies radar systems, communication equipment, and electronic components to India’s defence services.',
  },
  {
    symbol: 'DABUR',
    name: 'Dabur India Limited',
    sector: 'FMCG',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 524.3,
    dailyVolTargetPct: 18.9,
    avgDailyCrores: 195,
    driftAnnual: -0.02,
    about:
      'Dabur India makes packaged health supplements, hair oils, oral care, and fruit beverages rooted in Ayurvedic formulations. Its products are sold across domestic retail stores and international markets.',
  },
  {
    symbol: 'MARICO',
    name: 'Marico Limited',
    sector: 'FMCG',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 638.4,
    dailyVolTargetPct: 20.1,
    avgDailyCrores: 175,
    driftAnnual: 0.09,
    about:
      'Marico is a consumer goods company known for edible oils, coconut hair oils, and personal grooming brands. It sells across Indian supermarkets, kirana stores, and select Asian and African markets.',
  },
  {
    symbol: 'GODREJCP',
    name: 'Godrej Consumer Products',
    sector: 'FMCG',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1188.2,
    dailyVolTargetPct: 23.4,
    avgDailyCrores: 210,
    driftAnnual: 0.07,
    about:
      'Godrej Consumer Products produces household insecticides, soaps, hair colours, and air care items. Its operations span India, Indonesia, Africa, and Latin America.',
  },
  {
    symbol: 'TATACONSUM',
    name: 'Tata Consumer Products',
    sector: 'FMCG',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 956.8,
    dailyVolTargetPct: 21.7,
    avgDailyCrores: 260,
    driftAnnual: 0.06,
    about:
      'Tata Consumer Products markets packaged tea, coffee, salt, pulses, and bottled water across India and overseas. It also operates joint ventures in specialty retail beverages.',
  },
  {
    symbol: 'VBL',
    name: 'Varun Beverages Limited',
    sector: 'FMCG',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 586.4,
    dailyVolTargetPct: 29.8,
    avgDailyCrores: 520,
    driftAnnual: 0.16,
    splitInfo: {
      dayOffsetFromEnd: 54,
      ratio: 2.5,
      note: 'Adjusted for 2:5 stock split (face value ₹5 to ₹2); earlier prices scaled proportionally.',
    },
    about:
      'Varun Beverages is one of the largest franchise bottlers and distributors of carbonated soft drinks, juices, and packaged water across India and select international territories.',
  },
  {
    symbol: 'CIPLA',
    name: 'Cipla Limited',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 1492.5,
    dailyVolTargetPct: 20.8,
    avgDailyCrores: 390,
    driftAnnual: 0.11,
    about:
      'Cipla is a pharmaceutical manufacturer producing respiratory inhalers, generic medicines, and over-the-counter healthcare products for India, the United States, and South Africa.',
  },
  {
    symbol: 'BANKBARODA',
    name: 'Bank of Baroda',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 242.6,
    dailyVolTargetPct: 27.9,
    avgDailyCrores: 380,
    driftAnnual: 0.08,
    about:
      'Bank of Baroda is a public-sector commercial bank offering retail loans, corporate credit, agricultural banking, and international remittance services across India and overseas branches.',
  },
  {
    symbol: 'PNB',
    name: 'Punjab National Bank',
    sector: 'Banking & Finance',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 106.4,
    dailyVolTargetPct: 33.4,
    avgDailyCrores: 410,
    driftAnnual: 0.06,
    about:
      'Punjab National Bank is a large public-sector bank serving individual depositors, small businesses, farmers, and public enterprises across urban and semi-urban India.',
  },
  {
    symbol: 'ETERNAL',
    name: 'Eternal Limited (Zomato)',
    sector: 'Consumer Tech',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 268.5,
    dailyVolTargetPct: 38.6,
    avgDailyCrores: 960,
    driftAnnual: 0.24,
    about:
      'Eternal Limited operates online restaurant discovery, food delivery, and quick-commerce grocery delivery platforms across Indian cities, alongside restaurant supply services.',
  },
  {
    symbol: 'ADANIPOWER',
    name: 'Adani Power Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 534.2,
    dailyVolTargetPct: 41.2,
    avgDailyCrores: 510,
    driftAnnual: 0.09,
    about:
      'Adani Power is a private-sector thermal power producer operating large coal-fired power plants across several Indian states and supplying electricity under power purchase contracts.',
  },
  {
    symbol: 'VEDL',
    name: 'Vedanta Limited',
    sector: 'Metals & Mining',
    sizeCategory: 'Large Cap',
    indexMembership: 'NIFTY 100',
    targetClose: 458.9,
    dailyVolTargetPct: 32.5,
    avgDailyCrores: 470,
    driftAnnual: 0.19,
    about:
      'Vedanta Limited is a natural resources company extracting and processing zinc, lead, silver, aluminium, iron ore, and crude oil across operations in India and Africa.',
  },

  // === MID CAP (NIFTY MIDCAP 150) ===
  {
    symbol: 'FEDERALBNK',
    name: 'The Federal Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 198.4,
    dailyVolTargetPct: 23.2,
    avgDailyCrores: 245,
    driftAnnual: 0.14,
    about:
      'Federal Bank is a private-sector commercial bank headquartered in Kerala with branches nationwide. It serves retail depositors, non-resident Indians, small businesses, and corporate borrowers.',
  },
  {
    symbol: 'IDFCFIRSTB',
    name: 'IDFC First Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 66.8, // Intentionally below Rs 100 to demonstrate default filter
    dailyVolTargetPct: 28.4,
    avgDailyCrores: 290,
    driftAnnual: -0.08,
    about:
      'IDFC First Bank is a private-sector bank focused on retail deposits, consumer loans, MSME credit, and credit cards across Indian urban and semi-urban centres.',
  },
  {
    symbol: 'ASHOKLEY',
    name: 'Ashok Leyland Limited',
    sector: 'Automobiles',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 224.6,
    dailyVolTargetPct: 26.8,
    avgDailyCrores: 280,
    driftAnnual: 0.12,
    about:
      'Ashok Leyland manufactures commercial vehicles including heavy trucks, city buses, light commercial vehicles, and defence transport vehicles as part of the Hinduja Group.',
  },
  {
    symbol: 'MOTHERSON',
    name: 'Samvardhana Motherson Intl',
    sector: 'Automobiles',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 162.8,
    dailyVolTargetPct: 31.4,
    avgDailyCrores: 310,
    driftAnnual: 0.15,
    about:
      'Samvardhana Motherson International supplies wiring harnesses, rear-view mirrors, bumpers, and polymer modules to passenger car and commercial vehicle makers worldwide.',
  },
  {
    symbol: 'EXIDEIND',
    name: 'Exide Industries Limited',
    sector: 'Automobiles',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 436.5,
    dailyVolTargetPct: 33.8,
    avgDailyCrores: 215,
    driftAnnual: 0.13,
    about:
      'Exide Industries manufactures automotive lead-acid batteries, inverter batteries, and industrial power storage units, while developing lithium-ion cell manufacturing facilities in India.',
  },
  {
    symbol: 'SONACOMS',
    name: 'Sona BLW Precision Forgings',
    sector: 'Automobiles',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 642.0,
    dailyVolTargetPct: 31.9,
    avgDailyCrores: 165,
    driftAnnual: 0.08,
    about:
      'Sona Comstar designs and manufactures differential gears, starter motors, and traction motors used in passenger cars, commercial vehicles, and electric vehicles globally.',
  },
  {
    symbol: 'BHEL',
    name: 'Bharat Heavy Electricals',
    sector: 'Capital Goods',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 238.4,
    dailyVolTargetPct: 42.6,
    avgDailyCrores: 480,
    driftAnnual: 0.11,
    about:
      'BHEL is a public-sector engineering and manufacturing enterprise that builds turbines, boilers, transformers, and locomotives for power plants, railways, and heavy industry.',
  },
  {
    symbol: 'IRCTC',
    name: 'Indian Railway Catering & Tourism',
    sector: 'Consumer Services',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 814.5,
    dailyVolTargetPct: 27.4,
    avgDailyCrores: 270,
    driftAnnual: -0.04,
    about:
      'IRCTC manages online train ticket reservations, onboard catering, Rail Neer packaged drinking water, and rail-based tourism packages for Indian Railways passengers.',
  },
  {
    symbol: 'RVNL',
    name: 'Rail Vikas Nigam Limited',
    sector: 'Infrastructure',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 446.2,
    dailyVolTargetPct: 46.5,
    avgDailyCrores: 610,
    driftAnnual: 0.22,
    about:
      'Rail Vikas Nigam executes railway infrastructure projects including new tracks, gauge conversion, electrification, bridges, and metro construction across India.',
  },
  {
    symbol: 'IRFC',
    name: 'Indian Railway Finance Corp',
    sector: 'Banking & Finance',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 148.9,
    dailyVolTargetPct: 43.2,
    avgDailyCrores: 540,
    driftAnnual: 0.1,
    about:
      'IRFC raises funds from domestic and international bond markets to finance locomotives, coaches, and track expansion projects for Indian Railways.',
  },
  {
    symbol: 'NHPC',
    name: 'NHPC Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 84.5, // Intentionally below Rs 100
    dailyVolTargetPct: 34.5,
    avgDailyCrores: 240,
    driftAnnual: 0.07,
    about:
      'NHPC is a public-sector hydroelectric and renewable energy developer operating river-based power stations primarily across northern and northeastern India.',
  },
  {
    symbol: 'IGL',
    name: 'Indraprastha Gas Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 392.6,
    dailyVolTargetPct: 28.9,
    avgDailyCrores: 190,
    driftAnnual: -0.05,
    about:
      'Indraprastha Gas distributes compressed natural gas (CNG) to vehicles and piped cooking gas (PNG) to households and businesses in Delhi-NCR and neighbouring districts.',
  },
  {
    symbol: 'PETRONET',
    name: 'Petronet LNG Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 332.4,
    dailyVolTargetPct: 25.4,
    avgDailyCrores: 155,
    driftAnnual: 0.12,
    about:
      'Petronet LNG operates liquefied natural gas import and regasification terminals at Dahej and Kochi, supplying gas to power plants, fertiliser units, and city gas networks.',
  },
  {
    symbol: 'BIOCON',
    name: 'Biocon Limited',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 348.7,
    dailyVolTargetPct: 33.1,
    avgDailyCrores: 145,
    driftAnnual: 0.14,
    about:
      'Biocon is a biopharmaceutical company headquartered in Bengaluru developing insulins, biosimilars, and complex generic medicines alongside contract research services.',
  },
  {
    symbol: 'LAURUSLABS',
    name: 'Laurus Labs Limited',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 528.4,
    dailyVolTargetPct: 35.2,
    avgDailyCrores: 170,
    driftAnnual: 0.16,
    about:
      'Laurus Labs manufactures active pharmaceutical ingredients (APIs), finished dosage forms, and contract synthesis services for global drug makers.',
  },
  {
    symbol: 'MAXHEALTH',
    name: 'Max Healthcare Institute',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 1068.5,
    dailyVolTargetPct: 27.9,
    avgDailyCrores: 230,
    driftAnnual: 0.18,
    about:
      'Max Healthcare operates multi-specialty hospitals and diagnostic clinics across North and West India, providing tertiary medical care and surgical services.',
  },
  {
    symbol: 'FORTIS',
    name: 'Fortis Healthcare Limited',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 668.2,
    dailyVolTargetPct: 26.4,
    avgDailyCrores: 160,
    driftAnnual: 0.21,
    about:
      'Fortis Healthcare runs hospital facilities and pathology diagnostic centres across major Indian cities through its hospital network and Agilus Diagnostics subsidiary.',
  },
  {
    symbol: 'KPITTECH',
    name: 'KPIT Technologies Limited',
    sector: 'IT Services',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 1412.8,
    dailyVolTargetPct: 36.4,
    avgDailyCrores: 295,
    driftAnnual: 0.05,
    about:
      'KPIT Technologies builds embedded software for electric powertrains, autonomous driving systems, and connected vehicle platforms for global automobile manufacturers.',
  },
  {
    symbol: 'MPHASIS',
    name: 'Mphasis Limited',
    sector: 'IT Services',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 2890.0, // Intentionally above Rs 2000 to demonstrate default filter
    dailyVolTargetPct: 29.2,
    avgDailyCrores: 185,
    driftAnnual: 0.08,
    about:
      'Mphasis delivers cloud engineering, application modernization, and cognitive IT services, with a strong client concentration in global banking and insurance.',
  },
  {
    symbol: 'NMDC',
    name: 'NMDC Limited',
    sector: 'Metals & Mining',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 228.4,
    dailyVolTargetPct: 32.1,
    avgDailyCrores: 275,
    driftAnnual: 0.07,
    about:
      'NMDC is India’s largest iron ore producer under the Ministry of Steel, operating mechanised mines in Chhattisgarh and Karnataka that supply domestic steelmakers.',
  },
  {
    symbol: 'SAIL',
    name: 'Steel Authority of India',
    sector: 'Metals & Mining',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 118.4,
    dailyVolTargetPct: 37.8,
    avgDailyCrores: 320,
    driftAnnual: 0.02,
    about:
      'Steel Authority of India (SAIL) is a state-owned integrated steelmaker producing rails, structural steel, plates, and sheets at plants including Bhilai, Rourkela, and Bokaro.',
  },
  {
    symbol: 'VOLTAS',
    name: 'Voltas Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 1692.4,
    dailyVolTargetPct: 29.5,
    avgDailyCrores: 340,
    driftAnnual: 0.2,
    about:
      'Voltas, a Tata Group company, sells room air conditioners, commercial cooling systems, and home appliances while executing electro-mechanical engineering projects.',
  },
  {
    symbol: 'HAVELLS',
    name: 'Havells India Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 1684.0,
    dailyVolTargetPct: 23.8,
    avgDailyCrores: 240,
    driftAnnual: 0.11,
    about:
      'Havells India manufactures electrical cables, switchgear, lighting, ceiling fans, and Lloyd home appliances through manufacturing plants across India.',
  },
  {
    symbol: 'CROMPTON',
    name: 'Crompton Greaves Consumer Elec.',
    sector: 'Consumer Durables',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 396.5,
    dailyVolTargetPct: 27.1,
    avgDailyCrores: 140,
    driftAnnual: 0.14,
    about:
      'Crompton Greaves Consumer Electricals makes ceiling fans, residential water pumps, LED lighting, and kitchen appliances sold across retail hardware and online stores.',
  },
  {
    symbol: 'SUZLON',
    name: 'Suzlon Energy Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 62.4, // Intentionally below Rs 100
    dailyVolTargetPct: 48.5,
    avgDailyCrores: 640,
    driftAnnual: 0.26,
    about:
      'Suzlon Energy manufactures wind turbine generators and provides long-term operations and maintenance services for wind farms across India.',
  },
  {
    symbol: 'DELHIVERY',
    name: 'Delhivery Limited',
    sector: 'Logistics',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 356.8,
    dailyVolTargetPct: 33.9,
    avgDailyCrores: 135,
    driftAnnual: -0.04,
    about:
      'Delhivery operates an integrated parcel, freight, and warehousing logistics network serving e-commerce marketplaces, direct-to-consumer brands, and enterprise shippers across India.',
  },
  {
    symbol: 'JUBLFOOD',
    name: 'Jubilant FoodWorks Limited',
    sector: 'Consumer Services',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 644.5,
    dailyVolTargetPct: 29.4,
    avgDailyCrores: 165,
    driftAnnual: 0.12,
    about:
      'Jubilant FoodWorks operates quick-service restaurant chains including Domino’s Pizza and Popeyes across India and neighbouring countries.',
  },
  {
    symbol: 'LICHSGFIN',
    name: 'LIC Housing Finance Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 618.4,
    dailyVolTargetPct: 28.2,
    avgDailyCrores: 185,
    driftAnnual: 0.07,
    about:
      'LIC Housing Finance provides long-term residential mortgage loans to salaried and self-employed homebuyers across India, backed by Life Insurance Corporation.',
  },
  {
    symbol: 'TATACHEM',
    name: 'Tata Chemicals Limited',
    sector: 'Chemicals',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 1094.2,
    dailyVolTargetPct: 30.8,
    avgDailyCrores: 160,
    driftAnnual: 0.03,
    about:
      'Tata Chemicals produces soda ash, sodium bicarbonate, and industrial salts used in glass, detergents, and food processing, with plants in India, the US, UK, and Kenya.',
  },

  // === SMALL CAP (NIFTY SMALLCAP 250) ===
  {
    symbol: 'CDSL',
    name: 'Central Depository Services (India)',
    sector: 'Financial Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1648.5,
    dailyVolTargetPct: 41.8,
    avgDailyCrores: 590,
    driftAnnual: 0.25,
    splitInfo: {
      dayOffsetFromEnd: 68,
      ratio: 2,
      note: 'Adjusted for 1:1 bonus share issue; historical prices scaled to stay comparable.',
    },
    about:
      'CDSL is one of India’s two central securities depositories, holding Demat accounts for retail investors and facilitating electronic settlement of equity and mutual fund units.',
  },
  {
    symbol: 'CAMS',
    name: 'Computer Age Management Services',
    sector: 'Financial Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1945.0,
    dailyVolTargetPct: 31.6,
    avgDailyCrores: 175,
    driftAnnual: 0.16,
    about:
      'CAMS acts as a registrar and transfer agent for Indian mutual funds, processing investor transactions, KYC records, and account statements for asset management companies.',
  },
  {
    symbol: 'KALYANKJIL',
    name: 'Kalyan Jewellers India Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 688.4,
    dailyVolTargetPct: 42.4,
    avgDailyCrores: 310,
    driftAnnual: 0.24,
    about:
      'Kalyan Jewellers designs and retails gold, diamond, and studded jewellery through showrooms across India and the Middle East.',
  },
  {
    symbol: 'MANAPPURAM',
    name: 'Manappuram Finance Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 168.4,
    dailyVolTargetPct: 38.2,
    avgDailyCrores: 140,
    driftAnnual: -0.04,
    about:
      'Manappuram Finance is a non-banking financial company primarily offering short-term gold loans alongside microfinance, vehicle finance, and home loans.',
  },
  {
    symbol: 'CYIENT',
    name: 'Cyient Limited',
    sector: 'IT Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1842.0,
    dailyVolTargetPct: 34.1,
    avgDailyCrores: 88,
    driftAnnual: -0.02,
    about:
      'Cyient provides engineering, design, and geospatial software services to aerospace, rail, telecommunications, and semiconductor companies.',
  },
  {
    symbol: 'CESC',
    name: 'CESC Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 184.6,
    dailyVolTargetPct: 36.4,
    avgDailyCrores: 92,
    driftAnnual: 0.14,
    about:
      'CESC generates and distributes electricity to households and commercial users in Kolkata, Howrah, and select distribution circles across northern and western India.',
  },
  {
    symbol: 'CHAMBLFERT',
    name: 'Chambal Fertilisers & Chemicals',
    sector: 'Chemicals',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 492.3,
    dailyVolTargetPct: 31.8,
    avgDailyCrores: 74,
    driftAnnual: 0.15,
    about:
      'Chambal Fertilisers manufactures urea at its plants in Rajasthan and markets crop nutrients, seeds, and agricultural inputs across northern and central India.',
  },
  {
    symbol: 'BLUESTARCO',
    name: 'Blue Star Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1884.5,
    dailyVolTargetPct: 33.4,
    avgDailyCrores: 112,
    driftAnnual: 0.21,
    about:
      'Blue Star manufactures room air conditioners, deep freezers, and commercial HVAC cooling systems, and installs central air-conditioning for offices and hospitals.',
  },
  {
    symbol: 'VIPIND',
    name: 'VIP Industries Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 472.6,
    dailyVolTargetPct: 31.2,
    avgDailyCrores: 18,
    driftAnnual: -0.09,
    about:
      'VIP Industries manufactures and markets luggage, backpacks, and travel accessories under brands including VIP, Skybags, Carlton, and Aristocrat.',
  },
  {
    symbol: 'RADICO',
    name: 'Radico Khaitan Limited',
    sector: 'FMCG',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1965.4,
    dailyVolTargetPct: 30.6,
    avgDailyCrores: 64,
    driftAnnual: 0.17,
    about:
      'Radico Khaitan operates distilleries in Uttar Pradesh and Maharashtra producing branded spirits and industrial alcohol distributed across India and export markets.',
  },
  {
    symbol: 'PVRINOX',
    name: 'PVR INOX Limited',
    sector: 'Consumer Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1476.8,
    dailyVolTargetPct: 29.1,
    avgDailyCrores: 85,
    driftAnnual: -0.06,
    about:
      'PVR INOX is India’s largest multiplex cinema chain, operating movie screens, food and beverage counters, and in-cinema advertising across more than 100 cities.',
  },
  {
    symbol: 'DEVYANI',
    name: 'Devyani International Limited',
    sector: 'Consumer Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 172.4,
    dailyVolTargetPct: 34.8,
    avgDailyCrores: 58,
    driftAnnual: 0.04,
    about:
      'Devyani International is a quick-service restaurant franchisee operating KFC, Pizza Hut, and Costa Coffee outlets across India, Nepal, and Nigeria.',
  },
  {
    symbol: 'WESTLIFE',
    name: 'Westlife Foodworld Limited',
    sector: 'Consumer Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 794.2,
    dailyVolTargetPct: 28.4,
    avgDailyCrores: 9.2, // Moderate liquidity (2-10 Cr)
    driftAnnual: 0.02,
    about:
      'Westlife Foodworld owns and operates McDonald’s restaurants across western and southern India through dine-in outlets, McDelivery, and McCafé counters.',
  },
  {
    symbol: 'ASTERDM',
    name: 'Aster DM Healthcare Limited',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 458.6,
    dailyVolTargetPct: 32.7,
    avgDailyCrores: 46,
    driftAnnual: 0.14,
    about:
      'Aster DM Healthcare operates hospitals, clinics, and diagnostic pharmacies primarily across southern and western Indian states including Kerala, Karnataka, and Maharashtra.',
  },
  {
    symbol: 'BANDHANBNK',
    name: 'Bandhan Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 172.8,
    dailyVolTargetPct: 36.8,
    avgDailyCrores: 210,
    driftAnnual: -0.08,
    about:
      'Bandhan Bank is a commercial bank that originated from microfinance lending, offering small-ticket entrepreneur loans, retail savings, and housing finance across eastern and northern India.',
  },
  {
    symbol: 'BATAINDIA',
    name: 'Bata India Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1368.4,
    dailyVolTargetPct: 22.1,
    avgDailyCrores: 42,
    driftAnnual: -0.05,
    about:
      'Bata India retails footwear and accessories across thousands of company-operated stores, franchise outlets, and e-commerce platforms nationwide.',
  },
  {
    symbol: 'MGL',
    name: 'Mahanagar Gas Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1296.5,
    dailyVolTargetPct: 31.2,
    avgDailyCrores: 135,
    driftAnnual: 0.06,
    about:
      'Mahanagar Gas distributes compressed natural gas for public and private transport and piped natural gas to homes and industries across the Mumbai Metropolitan Region.',
  },
  {
    symbol: 'SJVN',
    name: 'SJVN Limited',
    sector: 'Energy & Power',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 112.4,
    dailyVolTargetPct: 44.1,
    avgDailyCrores: 165,
    driftAnnual: 0.04,
    about:
      'SJVN is a public-sector power producer operating hydroelectric stations in Himachal Pradesh alongside solar and wind projects across India.',
  },
  {
    symbol: 'RITES',
    name: 'RITES Limited',
    sector: 'Infrastructure',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 288.6,
    dailyVolTargetPct: 41.5,
    avgDailyCrores: 88,
    driftAnnual: 0.05,
    about:
      'RITES is an engineering consultancy and transport infrastructure company providing railway, metro, highway, and port design services in India and abroad.',
  },
  {
    symbol: 'KARURVYSYA',
    name: 'Karur Vysya Bank Limited',
    sector: 'Banking & Finance',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 226.4,
    dailyVolTargetPct: 27.5,
    avgDailyCrores: 44,
    driftAnnual: 0.16,
    about:
      'Karur Vysya Bank is an old-generation private-sector bank headquartered in Tamil Nadu serving small traders, agricultural borrowers, and retail depositors.',
  },
  {
    symbol: 'FINPIPE',
    name: 'Finolex Industries Limited',
    sector: 'Infrastructure',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 268.2,
    dailyVolTargetPct: 34.6,
    avgDailyCrores: 7.4, // Moderate liquidity -> pushes risk higher
    driftAnnual: 0.09,
    about:
      'Finolex Industries manufactures PVC pipes and fittings used in agricultural irrigation, residential plumbing, and municipal water supply projects.',
  },
  {
    symbol: 'AEGISLOG',
    name: 'Aegis Logistics Limited',
    sector: 'Logistics',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 814.3,
    dailyVolTargetPct: 43.8,
    avgDailyCrores: 115,
    driftAnnual: 0.22,
    about:
      'Aegis Logistics operates coastal liquid and LPG storage terminals at major Indian ports, handling imports and distribution for oil marketing and chemical companies.',
  },
  {
    symbol: 'GNFC',
    name: 'Gujarat Narmada Valley Fertilizers',
    sector: 'Chemicals',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 594.5,
    dailyVolTargetPct: 31.4,
    avgDailyCrores: 38,
    driftAnnual: -0.03,
    about:
      'GNFC manufactures industrial chemicals such as acetic acid and TDI alongside neem-coated urea and crop fertilisers at its complex in Bharuch, Gujarat.',
  },
  {
    symbol: 'TRIDENT',
    name: 'Trident Limited',
    sector: 'Textiles & Materials',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 34.8, // Intentionally < Rs 100
    dailyVolTargetPct: 39.2,
    avgDailyCrores: 46,
    driftAnnual: -0.05,
    about:
      'Trident Limited manufactures cotton yarn, terry towels, bed linen, and wheat-straw-based writing paper from plants in Punjab and Madhya Pradesh.',
  },
  {
    symbol: 'SYMPHONY',
    name: 'Symphony Limited',
    sector: 'Consumer Durables',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 1384.0,
    dailyVolTargetPct: 41.2,
    avgDailyCrores: 1.85, // < Rs 2 Cr -> Low liquidity (3 pts) + High vol (3 pts) + Small Cap (3 pts) = Higher risk (9 pts)
    driftAnnual: 0.14,
    about:
      'Symphony Limited designs and sells residential, commercial, and industrial air coolers across Indian retail outlets and international markets.',
  },
  {
    symbol: 'VSTIND',
    name: 'VST Industries Limited',
    sector: 'FMCG',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 332.5,
    dailyVolTargetPct: 35.4,
    avgDailyCrores: 1.65, // < Rs 2 Cr liquidity
    driftAnnual: 0.04,
    about:
      'VST Industries manufactures and distributes tobacco products and unmanufactured leaf tobacco from its facility in Hyderabad.',
  },
  {
    symbol: 'INDIACEM',
    name: 'The India Cements Limited',
    sector: 'Infrastructure',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 364.8,
    dailyVolTargetPct: 43.1,
    avgDailyCrores: 65,
    driftAnnual: 0.15,
    about:
      'India Cements manufactures Portland and blended cement from plants located primarily across Tamil Nadu, Andhra Pradesh, Telangana, and Rajasthan.',
  },
  {
    symbol: 'GRANULES',
    name: 'Granules India Limited',
    sector: 'Healthcare & Pharma',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 574.2,
    dailyVolTargetPct: 37.9,
    avgDailyCrores: 88,
    driftAnnual: 0.13,
    about:
      'Granules India produces active pharmaceutical ingredients, pharmaceutical formulation intermediates, and finished tablets such as paracetamol and ibuprofen for global exports.',
  },
  {
    symbol: 'LATENTVIEW',
    name: 'Latent View Analytics Limited',
    sector: 'IT Services',
    sizeCategory: 'Small Cap',
    indexMembership: 'NIFTY SMALLCAP 250',
    targetClose: 486.4,
    dailyVolTargetPct: 41.6,
    avgDailyCrores: 48,
    driftAnnual: 0.06,
    about:
      'Latent View Analytics offers data engineering, predictive analytics, and business intelligence consulting to technology, retail, and financial companies.',
  },
  {
    symbol: 'APOLLOTYRE',
    name: 'Apollo Tyres Limited',
    sector: 'Automobiles',
    sizeCategory: 'Mid Cap',
    indexMembership: 'NIFTY MIDCAP 150',
    targetClose: 514.8,
    dailyVolTargetPct: 26.2,
    avgDailyCrores: 145,
    driftAnnual: 0.09,
    about:
      'Apollo Tyres manufactures passenger car, truck, agricultural, and two-wheeler tyres in India and Europe, supplying vehicle makers and replacement retail shops.',
  },
];

// Deterministic PRNG (Mulberry32) so sample prices & volatility are reproducible across restarts & tests
function createRng(seedStr: string) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return function nextRandom() {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boxMullerNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function getLastNTradingDates(count: number, endIsoDate: string): string[] {
  const dates: string[] = [];
  const cursor = new Date(`${endIsoDate}T00:00:00Z`);
  while (dates.length < count) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return dates.reverse();
}

export const SAMPLE_AS_OF_DATE = '2026-11-27';

function buildHistoryForSpec(spec: SeedStockSpec, tradingDates: string[]): PriceBar[] {
  const rng = createRng(spec.symbol);
  const dailySigma = spec.dailyVolTargetPct / 100 / Math.sqrt(252);
  const dailyMu = spec.driftAnnual / 252;

  // Generate unscaled path backwards/forwards then normalize so final adjClose === spec.targetClose
  const rawSeries: number[] = [100];
  for (let i = 1; i < tradingDates.length; i++) {
    const z = boxMullerNormal(rng);
    const ret = dailyMu + dailySigma * z;
    const nextVal = Math.max(10, rawSeries[i - 1] * Math.exp(ret));
    rawSeries.push(nextVal);
  }

  const lastRaw = rawSeries[rawSeries.length - 1];
  const scaleFactor = spec.targetClose / lastRaw;

  const bars: PriceBar[] = tradingDates.map((tradeDate, idx) => {
    const adjClosePrice = Math.round(rawSeries[idx] * scaleFactor * 100) / 100;
    let closePrice = adjClosePrice;

    // If stock had a split/bonus during the year, raw close prior to split was higher
    if (spec.splitInfo && idx < tradingDates.length - spec.splitInfo.dayOffsetFromEnd) {
      closePrice = Math.round(adjClosePrice * spec.splitInfo.ratio * 100) / 100;
    }

    // Realistic volume around avgDailyCrores
    const noiseMult = 0.65 + rng() * 0.7;
    const targetTradedValue = spec.avgDailyCrores * 10_000_000 * noiseMult;
    const volume = Math.max(1000, Math.round(targetTradedValue / closePrice));
    const tradedValue = Math.round(volume * closePrice);

    return {
      tradeDate,
      closePrice,
      adjClosePrice,
      volume,
      tradedValue,
    };
  });

  return bars;
}

export function generateSampleDataset(): {
  stocks: StockWithHistory[];
  metadata: MarketDataMetadata;
} {
  const tradingDates = getLastNTradingDates(252, SAMPLE_AS_OF_DATE);

  const stocks: StockWithHistory[] = SEED_STOCKS.map((spec) => {
    const history = buildHistoryForSpec(spec, tradingDates);
    const risk = evaluateStockRisk(history, spec.sizeCategory);
    const latest = history[history.length - 1];
    const prev = history[history.length - 2];

    const adjCloses = history.map((h) => h.adjClosePrice);
    const high52w = Math.max(...adjCloses);
    const low52w = Math.min(...adjCloses);
    const avgDailyVolume = Math.round(
      history.slice(-63).reduce((acc, h) => acc + h.volume, 0) / Math.min(63, history.length),
    );
    const sparkline30d = history.slice(-30).map((h) => h.adjClosePrice);

    return {
      summary: {
        symbol: spec.symbol,
        name: spec.name,
        sector: spec.sector,
        sizeCategory: spec.sizeCategory,
        indexMembership: spec.indexMembership,
        about: spec.about,
        latestClose: latest.adjClosePrice,
        prevClose: prev.adjClosePrice,
        high52w,
        low52w,
        avgDailyVolume,
        avgDailyValueCr: risk.liquidityCrores,
        annualizedVolatility: risk.volatilityPct,
        riskScore: risk.totalScore,
        riskLevel: risk.riskLevel,
        riskExplanation: risk.explanation,
        sparkline30d,
        adjustmentNote: spec.splitInfo?.note ?? null,
        asOfDate: SAMPLE_AS_OF_DATE,
      },
      history,
    };
  });

  return {
    stocks,
    metadata: {
      asOfDate: SAMPLE_AS_OF_DATE,
      dataSource: 'sample',
      lastSyncedAt: new Date().toISOString(),
      stockCount: stocks.length,
    },
  };
}

export class SampleMarketDataProvider implements MarketDataProvider {
  readonly providerName = 'Sample NSE NIFTY 500 Dataset';
  readonly sourceType = 'sample' as const;

  async fetchUniverse(): Promise<UniverseConstituent[]> {
    return SEED_STOCKS.map((s) => ({
      symbol: s.symbol,
      name: s.name,
      sector: s.sector,
      sizeCategory: s.sizeCategory,
      indexMembership: s.indexMembership,
    }));
  }

  async fetchLatestBhavcopy(): Promise<Map<string, BhavcopyEntry>> {
    const dataset = generateSampleDataset();
    const map = new Map<string, BhavcopyEntry>();
    for (const item of dataset.stocks) {
      const latest = item.history[item.history.length - 1];
      const prev = item.history[item.history.length - 2];
      map.set(item.summary.symbol, {
        symbol: item.summary.symbol,
        tradeDate: latest.tradeDate,
        closePrice: latest.closePrice,
        prevClose: prev.closePrice,
        volume: latest.volume,
        tradedValue: latest.tradedValue,
      });
    }
    return map;
  }

  async fetchOneYearHistory(symbol: string): Promise<PriceBar[]> {
    const spec = SEED_STOCKS.find((s) => s.symbol === symbol);
    if (!spec) return [];
    const tradingDates = getLastNTradingDates(252, SAMPLE_AS_OF_DATE);
    return buildHistoryForSpec(spec, tradingDates);
  }

  async loadFullDataset(): Promise<{
    stocks: StockWithHistory[];
    metadata: MarketDataMetadata;
  }> {
    return generateSampleDataset();
  }
}
