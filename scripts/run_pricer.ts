import { priceOption } from '../services/option_pricer';

async function main() {
  // Sample inputs
  const input = {
    optionType: 'call',
    spotPrice: 100,
    strikePrice: 105,
    timeToMaturity: 30 / 365, // 30 days
    riskFreeRate: 0.02,
    volatility: 0.25,
    numPaths: 3000,
    numSteps: 120,
    texts: [
      'Company X reported quarterly earnings that beat expectations and issued a bullish outlook.',
      'Analysts upgrade the stock; rally expected.'
    ],
  useDL: true, // set to true to call the local mock DL API
  } as const;

  try {
    const result = await priceOption(input as any);
    console.log('Pricer result:');
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('Pricing failed:', err);
  }
}

main();
