export interface ClickHouseConfig {
    host: string;
    port: number;
    user: string;
    password: string;
    database: string;
    /** Use HTTPS (default: true for cloud, false for localhost) */
    secure?: boolean;
}
export type OHLCVInterval = '1m' | '5m' | '15m' | '1h' | '1d' | '1w' | '1mo' | '3mo' | '1y' | '5y' | 'max';
export interface OHLCVBar {
    ticker: string;
    /** ISO timestamp string (1m/5m/15m/1h) or date string (1d) */
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    vwap: number | null;
    transactions: number | null;
}
export interface OHLCVParams {
    ticker: string;
    interval: OHLCVInterval;
    start?: string;
    end?: string;
}
export interface OHLCVMultiParams {
    tickers: string[];
    interval: OHLCVInterval;
    start?: string;
    end?: string;
}
export interface ReturnData {
    ticker: string;
    startPrice: number;
    endPrice: number;
    returnPct: number;
}
export interface LatestPrice {
    ticker: string;
    date: string;
    close: number;
    prevClose: number;
    changePct: number;
    volume: number;
}
export type FiscalPeriod = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'FY';
export type FinancialTimeframe = 'annual' | 'quarterly';
export interface Financial {
    ticker: string;
    cik: string | null;
    periodStart: string | null;
    periodEnd: string;
    fiscalYear: string;
    fiscalPeriod: string;
    formType: string;
    filedDate: string | null;
    accessionNumber: string | null;
    revenue: number | null;
    costOfRevenue: number | null;
    grossProfit: number | null;
    operatingExpenses: number | null;
    operatingIncome: number | null;
    netIncome: number | null;
    basicEps: number | null;
    dilutedEps: number | null;
    researchAndDev: number | null;
    sgaExpenses: number | null;
    incomeTax: number | null;
    interestExpense: number | null;
    ebitda: number | null;
    totalAssets: number | null;
    currentAssets: number | null;
    noncurrentAssets: number | null;
    totalLiabilities: number | null;
    currentLiabilities: number | null;
    noncurrentLiabilities: number | null;
    totalEquity: number | null;
    retainedEarnings: number | null;
    longTermDebt: number | null;
    shortTermDebt: number | null;
    cashAndEquivalents: number | null;
    inventory: number | null;
    accountsReceivable: number | null;
    accountsPayable: number | null;
    goodwill: number | null;
    operatingCashFlow: number | null;
    investingCashFlow: number | null;
    financingCashFlow: number | null;
    capex: number | null;
    dividendsPaid: number | null;
    depreciationAmortization: number | null;
    sharesOutstanding: number | null;
    weightedAvgSharesBasic: number | null;
    weightedAvgSharesDiluted: number | null;
    stockBasedCompensation: number | null;
    buybackValue: number | null;
    dividendsPerShare: number | null;
    timeframe: 'annual' | 'quarterly';
}
export interface FinancialsParams {
    ticker: string;
    timeframe?: FinancialTimeframe;
    fiscalYear?: string;
    fiscalPeriod?: FiscalPeriod;
    limit?: number;
}
export interface MetricParams {
    tickers: string[];
    metric: keyof Financial;
    timeframe?: FinancialTimeframe;
    limit?: number;
}
export interface MetricDataPoint {
    ticker: string;
    periodEnd: string;
    fiscalYear: string;
    fiscalPeriod: string;
    value: number | null;
}
export interface UniverseEntry {
    ticker: string;
    name: string;
    type: string;
    exchange: string;
    micCode: string | null;
    sector: string | null;
    sicCode: string | null;
    marketCap: number | null;
    active: boolean;
    description: string | null;
    homepageUrl: string | null;
    totalEmployees: number | null;
    listDate: string | null;
    cik: string | null;
    sicDescription: string | null;
    addressCity: string | null;
    addressState: string | null;
}
export interface UniverseFilters {
    sector?: string;
    exchange?: string;
    type?: string;
    active?: boolean;
    minMarketCap?: number;
    maxMarketCap?: number;
}
export interface SectorSummary {
    sector: string;
    tickerCount: number;
    totalMarketCap: number;
}
export interface Dividend {
    ticker: string;
    exDividendDate: string;
    declarationDate: string | null;
    recordDate: string | null;
    payDate: string | null;
    cashAmount: number;
    currency: string;
    frequency: number;
    dividendType: string;
}
export interface StockSplit {
    ticker: string;
    executionDate: string;
    splitFrom: number;
    splitTo: number;
}
export interface TreasuryYield {
    date: string;
    yield1Month: number | null;
    yield3Month: number | null;
    yield1Year: number | null;
    yield2Year: number | null;
    yield5Year: number | null;
    yield10Year: number | null;
    yield30Year: number | null;
}
export interface YieldCurvePoint {
    maturity: string;
    yield: number | null;
}
export interface InflationData {
    date: string;
    cpi: number | null;
    cpiCore: number | null;
    pce: number | null;
    pceCore: number | null;
    pceSpending: number | null;
}
export interface LaborMarketData {
    date: string;
    unemploymentRate: number | null;
    laborForceParticipationRate: number | null;
    avgHourlyEarnings: number | null;
    jobOpenings: number | null;
}
export interface InflationExpectation {
    date: string;
    market5Year: number | null;
    market10Year: number | null;
    forwardYears5To10: number | null;
    model1Year: number | null;
    model5Year: number | null;
    model10Year: number | null;
    model30Year: number | null;
}
export interface DateRangeParams {
    start?: string;
    end?: string;
}
export type PutCall = 'call' | 'put';
export interface OptionContract {
    underlying: string;
    expiration: string;
    strike: number;
    putCall: PutCall;
    open: number | null;
    high: number | null;
    low: number | null;
    close: number | null;
    volume: number;
    tradeCount: number;
    bid: number;
    ask: number;
    bidSize: number;
    askSize: number;
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
    rho: number;
    vanna: number | null;
    charm: number | null;
    vomma: number | null;
    veta: number | null;
    speed: number | null;
    zomma: number | null;
    color: number | null;
    ultima: number | null;
    epsilon: number | null;
    lambda: number | null;
    vera: number | null;
    impliedVol: number;
    ivError: number | null;
    openInterest: number;
    underlyingPrice: number | null;
    snapshotDate: string;
}
export interface OptionChain {
    underlying: string;
    expiration: string;
    snapshotDate: string;
    calls: OptionContract[];
    puts: OptionContract[];
}
export interface IVSurfacePoint {
    expiration: string;
    strike: number;
    impliedVol: number;
    delta: number;
    putCall: PutCall;
    volume: number;
    openInterest: number;
}
export interface GreeksSnapshot {
    strike: number;
    putCall: PutCall;
    delta: number;
    gamma: number;
    theta: number;
    vega: number;
    rho: number;
    vanna: number | null;
    charm: number | null;
    vomma: number | null;
    veta: number | null;
    speed: number | null;
    zomma: number | null;
    color: number | null;
    ultima: number | null;
}
export interface OIProfilePoint {
    strike: number;
    callOI: number;
    putOI: number;
}
export interface VolumeProfilePoint {
    strike: number;
    callVolume: number;
    putVolume: number;
}
export interface OptionChainParams {
    underlying: string;
    expiration: string;
    snapshotDate?: string;
}
export interface OptionSurfaceParams {
    underlying: string;
    snapshotDate?: string;
}
export interface QueryResult<T = Record<string, unknown>> {
    rows: T[];
    rowCount: number;
    elapsedMs: number;
}
export interface SchemaColumn {
    table: string;
    name: string;
    type: string;
}
export interface FlowSurfacePoint {
    expiration: string;
    strike: number;
    dte: number;
    bullishNotional: number;
    bearishNotional: number;
    netFlow: number;
    biasRatio: number;
}
export interface FlowSurfaceResult {
    tradeDate: string;
    points: FlowSurfacePoint[];
}
export interface FlowSurfaceParams {
    underlying: string;
    tradeDate?: string;
}
export interface UniverseEntryV2 {
    ticker: string;
    name: string;
    type: string;
    exchange: string;
    micCode: string | null;
    sector: string | null;
    industry: string | null;
    sicCode: string | null;
    sicDescription: string | null;
    marketCap: number | null;
    sharesOutstanding: number | null;
    description: string | null;
    homepageUrl: string | null;
    totalEmployees: number | null;
    listDate: string | null;
    cik: string | null;
    addressCity: string | null;
    addressState: string | null;
    country: string | null;
    currency: string | null;
    compositeFigi: string | null;
    isEtf: boolean;
    isActivelyTrading: boolean;
}
export interface DividendV2 extends Dividend {
    adjustedAmount: number | null;
    yieldAtExDate: number | null;
}
export interface StockSplitV2 extends StockSplit {
    ratio: number;
}
export interface InterestRates {
    date: string;
    yield1Month: number | null;
    yield2Month: number | null;
    yield3Month: number | null;
    yield6Month: number | null;
    yield1Year: number | null;
    yield2Year: number | null;
    yield3Year: number | null;
    yield5Year: number | null;
    yield7Year: number | null;
    yield10Year: number | null;
    yield20Year: number | null;
    yield30Year: number | null;
    fedFundsRate: number | null;
    sofr: number | null;
    tbill3m: number | null;
    commercialPaper3m: number | null;
    aaaYield: number | null;
    baaYield: number | null;
    igOas: number | null;
    hyOas: number | null;
    tips5y: number | null;
    tips10y: number | null;
}
export interface LaborMarketDataV2 extends LaborMarketData {
    quitsRate: number | null;
    hiresRate: number | null;
}
export interface MacroDailyData {
    date: string;
    vix: number | null;
    usdIndex: number | null;
    yieldCurve10y2y: number | null;
    yieldCurve10y3m: number | null;
    wtiCrude: number | null;
    goldPrice: number | null;
}
export interface MacroWeeklyData {
    date: string;
    financialStress: number | null;
    financialConditions: number | null;
    mortgageRate30y: number | null;
    initialClaims: number | null;
    continuedClaims: number | null;
}
export interface MacroMonthlyData {
    date: string;
    realGdp: number | null;
    consumerSentiment: number | null;
    retailSales: number | null;
    housingStarts: number | null;
    nonfarmPayrolls: number | null;
    industrialProduction: number | null;
    autoSales: number | null;
    m2MoneySupply: number | null;
    personalSavingsRate: number | null;
    realPersonalIncome: number | null;
    caseShiller: number | null;
    capacityUtilization: number | null;
    leadingIndex: number | null;
    bankLending: number | null;
    recession: number | null;
    sahmRule: number | null;
}
export interface EconomicSeriesPoint {
    seriesId: string;
    date: string;
    value: number;
}
export interface CommodityOHLCVDaily {
    ticker: string;
    name: string;
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
export type CommodityIntradayInterval = '15m' | '1h' | '4h';
export interface CommodityOHLCVIntraday {
    ticker: string;
    name: string;
    interval: CommodityIntradayInterval;
    timestamp: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
export interface EIAPetroleumWeekly {
    date: string;
    crudeProduction: number | null;
    crudeImports: number | null;
    crudeExports: number | null;
    crudeStocks: number | null;
    sprStocks: number | null;
    gasolineStocks: number | null;
    distillateStocks: number | null;
    productSupplied: number | null;
    gasolineSupplied: number | null;
    distillateSupplied: number | null;
    jetFuelSupplied: number | null;
    refineryUtilization: number | null;
    refineryInputs: number | null;
}
export interface EIAPetroleumMonthly {
    date: string;
    opecProduction: number | null;
    usProduction: number | null;
    russiaProduction: number | null;
    saudiProduction: number | null;
    iranProduction: number | null;
    iraqProduction: number | null;
    uaeProduction: number | null;
    worldProduction: number | null;
    importsPersianGulf: number | null;
    importsCanada: number | null;
    importsMexico: number | null;
    importsTotal: number | null;
}
export type AnalystEstimatePeriod = 'annual' | 'quarter';
export interface AnalystEstimate {
    ticker: string;
    date: string;
    period: AnalystEstimatePeriod;
    revenueLow: number | null;
    revenueHigh: number | null;
    revenueAvg: number | null;
    ebitdaLow: number | null;
    ebitdaHigh: number | null;
    ebitdaAvg: number | null;
    ebitLow: number | null;
    ebitHigh: number | null;
    ebitAvg: number | null;
    netIncomeLow: number | null;
    netIncomeHigh: number | null;
    netIncomeAvg: number | null;
    epsLow: number | null;
    epsHigh: number | null;
    epsAvg: number | null;
    sgaLow: number | null;
    sgaHigh: number | null;
    sgaAvg: number | null;
    numAnalystsRevenue: number | null;
    numAnalystsEps: number | null;
}
export interface PriceTargetConsensus {
    ticker: string;
    snapshotDate: string;
    targetHigh: number | null;
    targetLow: number | null;
    targetConsensus: number | null;
    targetMedian: number | null;
    lastMonthCount: number | null;
    lastMonthAvg: number | null;
    lastQuarterCount: number | null;
    lastQuarterAvg: number | null;
    lastYearCount: number | null;
    lastYearAvg: number | null;
    allTimeCount: number | null;
    allTimeAvg: number | null;
    publishers: string[];
}
export interface PriceTargetChange {
    ticker: string;
    publishedDate: string;
    newsPublisher: string;
    newsUrl: string;
    newsTitle: string;
    analystCompany: string;
    analystName: string;
    priceTargetOld: number | null;
    priceTargetNew: number | null;
    priceWhenPosted: number | null;
}
export type AnalystGradeAction = 'upgrade' | 'downgrade' | 'maintain' | 'initiate' | 'reiterate';
export interface AnalystGrade {
    ticker: string;
    date: string;
    gradingCompany: string;
    previousGrade: string | null;
    newGrade: string;
    action: AnalystGradeAction;
}
export interface AnalystGradesConsensus {
    ticker: string;
    snapshotDate: string;
    strongBuy: number;
    buy: number;
    hold: number;
    sell: number;
    strongSell: number;
    consensus: string;
}
export interface EarningsEvent {
    ticker: string;
    reportDate: string;
    epsActual: number | null;
    epsEstimated: number | null;
    revenueActual: number | null;
    revenueEstimated: number | null;
    lastUpdated: string | null;
}
export interface COTReport {
    cftcContractMarketCode: string;
    reportDate: string;
    symbol: string;
    name: string;
    sector: string;
    marketAndExchangeNames: string;
    cftcMarketCode: string;
    noncommercialLong: number | null;
    noncommercialShort: number | null;
    noncommercialSpreads: number | null;
    commercialLong: number | null;
    commercialShort: number | null;
    totalReportableLong: number | null;
    totalReportableShort: number | null;
    nonreportableLong: number | null;
    nonreportableShort: number | null;
    openInterestAll: number | null;
    changeNoncommercialLong: number | null;
    changeNoncommercialShort: number | null;
    changeCommercialLong: number | null;
    changeCommercialShort: number | null;
    pctOpenInterestNoncommLong: number | null;
    pctOpenInterestNoncommShort: number | null;
    pctOpenInterestCommLong: number | null;
    pctOpenInterestCommShort: number | null;
    tradersTotal: number | null;
    tradersNoncommLong: number | null;
    tradersNoncommShort: number | null;
    tradersCommLong: number | null;
    tradersCommShort: number | null;
}
export interface SenateTrade {
    ticker: string;
    firstName: string;
    lastName: string;
    office: string;
    transactionDate: string;
    disclosureDate: string;
    owner: string;
    assetDescription: string;
    assetType: string;
    transactionType: string;
    amountRange: string;
    amountMin: number | null;
    amountMax: number | null;
    comment: string | null;
    link: string | null;
}
export interface HouseTrade extends SenateTrade {
    district: string | null;
}
export type NewsCategory = 'stock' | 'press_release' | 'general' | 'crypto' | 'forex';
export interface NewsArticle {
    ticker: string | null;
    publishedAt: string;
    category: NewsCategory;
    publisher: string;
    site: string;
    title: string;
    text: string;
    url: string;
    imageUrl: string | null;
}
export type CryptoIntradayInterval = '1m' | '5m' | '15m' | '30m' | '1h' | '4h';
export type ForexIntradayInterval = '1m' | '5m' | '15m' | '30m' | '1h' | '4h';
export type IndexIntradayInterval = '1m' | '5m' | '15m' | '30m' | '1h';
interface AssetDailyBase {
    symbol: string;
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    vwap: number | null;
    change: number | null;
    changePercent: number | null;
}
interface AssetIntradayBase {
    symbol: string;
    timestamp: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
export type CryptoOHLCVDaily = AssetDailyBase;
export interface CryptoOHLCVIntraday extends AssetIntradayBase {
    interval: CryptoIntradayInterval;
}
export interface CryptoOHLCVParams {
    symbol: string;
    start?: string;
    end?: string;
}
export interface CryptoIntradayParams {
    symbol: string;
    interval: CryptoIntradayInterval;
    start?: string;
    end?: string;
}
export type ForexOHLCVDaily = AssetDailyBase;
export interface ForexOHLCVIntraday extends AssetIntradayBase {
    interval: ForexIntradayInterval;
}
export interface ForexOHLCVParams {
    symbol: string;
    start?: string;
    end?: string;
}
export interface ForexIntradayParams {
    symbol: string;
    interval: ForexIntradayInterval;
    start?: string;
    end?: string;
}
export type IndexOHLCVDaily = AssetDailyBase;
export interface IndexOHLCVIntraday extends AssetIntradayBase {
    interval: IndexIntradayInterval;
}
export interface IndexOHLCVParams {
    symbol: string;
    start?: string;
    end?: string;
}
export interface IndexIntradayParams {
    symbol: string;
    interval: IndexIntradayInterval;
    start?: string;
    end?: string;
}
export interface ETFInfo {
    symbol: string;
    name: string;
    description: string | null;
    isin: string | null;
    cusip: string | null;
    domicile: string | null;
    etfCompany: string | null;
    assetClass: string | null;
    isActivelyTrading: boolean;
    expenseRatio: number | null;
    assetsUnderManagement: number | null;
    avgVolume: number | null;
    inceptionDate: string | null;
    nav: number | null;
    navCurrency: string | null;
    holdingsCount: number | null;
    website: string | null;
}
export interface ETFHolding {
    etfSymbol: string;
    asOfDate: string;
    holdingSymbol: string;
    holdingName: string;
    isin: string | null;
    cusip: string | null;
    sharesNumber: number | null;
    weightPercentage: number;
    marketValue: number | null;
}
export interface ETFSectorWeighting {
    etfSymbol: string;
    asOfDate: string;
    sector: string;
    weightPercentage: number;
}
export interface ETFCountryWeighting {
    etfSymbol: string;
    asOfDate: string;
    country: string;
    weightPercentage: number;
}
export interface ETFAssetExposure {
    etfSymbol: string;
    asOfDate: string;
    holdingSymbol: string;
    sharesNumber: number | null;
    weightPercentage: number;
    marketValue: number | null;
}
export interface CompanyExecutive {
    ticker: string;
    cik: string | null;
    filingDate: string;
    acceptedDate: string | null;
    nameAndPosition: string;
    year: number;
    salary: number | null;
    bonus: number | null;
    stockAward: number | null;
    optionAward: number | null;
    incentivePlanCompensation: number | null;
    allOtherCompensation: number | null;
    total: number | null;
    url: string | null;
}
export interface CompanyPeer {
    ticker: string;
    peerTicker: string;
    peerCompanyName: string | null;
    peerPrice: number | null;
    peerMarketCap: number | null;
    asOfDate: string;
}
export interface ShareFloat {
    ticker: string;
    asOfDate: string;
    freeFloatPct: number | null;
    floatShares: number | null;
    outstandingShares: number | null;
    filingUrl: string | null;
}
export interface MarketCapHistory {
    ticker: string;
    date: string;
    marketCap: number;
}
export interface MergerAcquisition {
    acquirerTicker: string | null;
    acquirerCompanyName: string;
    acquirerCik: string | null;
    targetTicker: string | null;
    targetCompanyName: string;
    targetCik: string | null;
    transactionDate: string;
    acceptedDate: string | null;
    transactionValue: number | null;
    link: string | null;
}
export interface InstitutionalHolder {
    ticker: string;
    cik: string;
    filingDate: string;
    acceptedDate: string | null;
    cusip: string | null;
    nameOfReportingPerson: string;
    citizenshipOrPlaceOfOrganization: string | null;
    soleVotingPower: number | null;
    sharedVotingPower: number | null;
    soleDispositivePower: number | null;
    sharedDispositivePower: number | null;
    amountBeneficiallyOwned: number | null;
    percentOfClass: number | null;
    typeOfReportingPerson: string | null;
    filingUrl: string | null;
}
export type FiscalPeriodMetric = 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'FY' | 'annual' | 'quarter';
interface RatioCommon {
    grossProfitMargin: number | null;
    ebitMargin: number | null;
    ebitdaMargin: number | null;
    operatingProfitMargin: number | null;
    pretaxProfitMargin: number | null;
    continuousOperationsProfitMargin: number | null;
    netProfitMargin: number | null;
    bottomLineProfitMargin: number | null;
    receivablesTurnover: number | null;
    payablesTurnover: number | null;
    inventoryTurnover: number | null;
    fixedAssetTurnover: number | null;
    assetTurnover: number | null;
    currentRatio: number | null;
    quickRatio: number | null;
    solvencyRatio: number | null;
    cashRatio: number | null;
    priceToEarningsRatio: number | null;
    priceToEarningsGrowthRatio: number | null;
    forwardPriceToEarningsGrowthRatio: number | null;
    priceToBookRatio: number | null;
    priceToSalesRatio: number | null;
    priceToFreeCashFlowRatio: number | null;
    priceToOperatingCashFlowRatio: number | null;
    debtToAssetsRatio: number | null;
    debtToEquityRatio: number | null;
    debtToCapitalRatio: number | null;
    longTermDebtToCapitalRatio: number | null;
    financialLeverageRatio: number | null;
    workingCapitalTurnoverRatio: number | null;
    operatingCashFlowRatio: number | null;
    operatingCashFlowSalesRatio: number | null;
    freeCashFlowOperatingCashFlowRatio: number | null;
    debtServiceCoverageRatio: number | null;
    interestCoverageRatio: number | null;
    shortTermOperatingCashFlowCoverageRatio: number | null;
    operatingCashFlowCoverageRatio: number | null;
    capitalExpenditureCoverageRatio: number | null;
    dividendPaidAndCapexCoverageRatio: number | null;
    dividendPayoutRatio: number | null;
    dividendYield: number | null;
    revenuePerShare: number | null;
    netIncomePerShare: number | null;
    interestDebtPerShare: number | null;
    cashPerShare: number | null;
    bookValuePerShare: number | null;
    tangibleBookValuePerShare: number | null;
    shareholdersEquityPerShare: number | null;
    operatingCashFlowPerShare: number | null;
    capexPerShare: number | null;
    freeCashFlowPerShare: number | null;
    dividendPerShare: number | null;
    netIncomePerEbt: number | null;
    ebtPerEbit: number | null;
    priceToFairValue: number | null;
    debtToMarketCap: number | null;
    effectiveTaxRate: number | null;
    enterpriseValueMultiple: number | null;
}
export interface FinancialRatios extends RatioCommon {
    symbol: string;
    date: string;
    fiscalYear: string;
    period: FiscalPeriodMetric;
    reportedCurrency: string;
    dividendYieldPercentage: number | null;
}
export interface FinancialRatiosTTM extends RatioCommon {
    symbol: string;
    snapshotDate: string;
    enterpriseValue: number | null;
}
interface KeyMetricsCommon {
    marketCap: number | null;
    enterpriseValue: number | null;
    evToSales: number | null;
    evToOperatingCashFlow: number | null;
    evToFreeCashFlow: number | null;
    evToEbitda: number | null;
    netDebtToEbitda: number | null;
    currentRatio: number | null;
    incomeQuality: number | null;
    grahamNumber: number | null;
    grahamNetNet: number | null;
    taxBurden: number | null;
    interestBurden: number | null;
    workingCapital: number | null;
    investedCapital: number | null;
    returnOnAssets: number | null;
    operatingReturnOnAssets: number | null;
    returnOnTangibleAssets: number | null;
    returnOnEquity: number | null;
    returnOnInvestedCapital: number | null;
    returnOnCapitalEmployed: number | null;
    earningsYield: number | null;
    freeCashFlowYield: number | null;
    capexToOperatingCashFlow: number | null;
    capexToDepreciation: number | null;
    capexToRevenue: number | null;
    salesGeneralAndAdministrativeToRevenue: number | null;
    researchAndDevelopementToRevenue: number | null;
    stockBasedCompensationToRevenue: number | null;
    intangiblesToTotalAssets: number | null;
    averageReceivables: number | null;
    averagePayables: number | null;
    averageInventory: number | null;
    daysOfSalesOutstanding: number | null;
    daysOfPayablesOutstanding: number | null;
    daysOfInventoryOutstanding: number | null;
    operatingCycle: number | null;
    cashConversionCycle: number | null;
    freeCashFlowToEquity: number | null;
    freeCashFlowToFirm: number | null;
    tangibleAssetValue: number | null;
    netCurrentAssetValue: number | null;
}
export interface KeyMetrics extends KeyMetricsCommon {
    symbol: string;
    date: string;
    fiscalYear: string;
    period: FiscalPeriodMetric;
    reportedCurrency: string;
}
export interface KeyMetricsTTM extends KeyMetricsCommon {
    symbol: string;
    snapshotDate: string;
}
export interface GrowthMetrics {
    symbol: string;
    date: string;
    fiscalYear: string;
    period: FiscalPeriodMetric;
    reportedCurrency: string;
    revenueGrowth: number | null;
    grossProfitGrowth: number | null;
    ebitGrowth: number | null;
    operatingIncomeGrowth: number | null;
    netIncomeGrowth: number | null;
    epsGrowth: number | null;
    epsDilutedGrowth: number | null;
    weightedAverageSharesGrowth: number | null;
    weightedAverageSharesDilutedGrowth: number | null;
    dividendsPerShareGrowth: number | null;
    operatingCashFlowGrowth: number | null;
    receivablesGrowth: number | null;
    inventoryGrowth: number | null;
    assetGrowth: number | null;
    bookValuePerShareGrowth: number | null;
    debtGrowth: number | null;
    rdExpenseGrowth: number | null;
    sgaExpensesGrowth: number | null;
    freeCashFlowGrowth: number | null;
    ebitdaGrowth: number | null;
    growthCapitalExpenditure: number | null;
    tenYRevenueGrowthPerShare: number | null;
    fiveYRevenueGrowthPerShare: number | null;
    threeYRevenueGrowthPerShare: number | null;
    tenYOperatingCfGrowthPerShare: number | null;
    fiveYOperatingCfGrowthPerShare: number | null;
    threeYOperatingCfGrowthPerShare: number | null;
    tenYNetIncomeGrowthPerShare: number | null;
    fiveYNetIncomeGrowthPerShare: number | null;
    threeYNetIncomeGrowthPerShare: number | null;
    tenYShareholdersEquityGrowthPerShare: number | null;
    fiveYShareholdersEquityGrowthPerShare: number | null;
    threeYShareholdersEquityGrowthPerShare: number | null;
    tenYDividendPerShareGrowthPerShare: number | null;
    fiveYDividendPerShareGrowthPerShare: number | null;
    threeYDividendPerShareGrowthPerShare: number | null;
    tenYBottomLineNetIncomeGrowthPerShare: number | null;
    fiveYBottomLineNetIncomeGrowthPerShare: number | null;
    threeYBottomLineNetIncomeGrowthPerShare: number | null;
}
export interface EnterpriseValue {
    symbol: string;
    date: string;
    stockPrice: number;
    numberOfShares: number;
    marketCapitalization: number;
    minusCashAndCashEquivalents: number;
    addTotalDebt: number;
    enterpriseValue: number;
}
export type DCFValuationFlavor = 'basic' | 'levered';
export interface DCFValuation {
    symbol: string;
    snapshotDate: string;
    flavor: DCFValuationFlavor;
    dcf: number;
    stockPrice: number;
}
export interface OwnerEarnings {
    symbol: string;
    date: string;
    fiscalYear: string;
    period: FiscalPeriodMetric;
    reportedCurrency: string;
    averagePpe: number | null;
    maintenanceCapex: number | null;
    ownersEarnings: number | null;
    growthCapex: number | null;
    ownersEarningsPerShare: number | null;
}
export interface FinancialScores {
    symbol: string;
    snapshotDate: string;
    reportedCurrency: string;
    altmanZScore: number | null;
    piotroskiScore: number | null;
    workingCapital: number | null;
    totalAssets: number | null;
    retainedEarnings: number | null;
    ebit: number | null;
    marketCap: number | null;
    totalLiabilities: number | null;
    revenue: number | null;
}
export {};
//# sourceMappingURL=types.d.ts.map