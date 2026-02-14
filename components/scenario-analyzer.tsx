'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  ComposedChart,
} from 'recharts';

interface ScenarioInput {
  spot: number;
  strike: number;
  timeToMaturity: number;
  volatility: number;
  riskFreeRate: number;
}

interface ScenarioResult {
  label: string;
  volatility: number;
  daysToMaturity: number;
  optionPrice: number;
  delta: number;
  vega: number;
  theta: number;
  priceChangePercent: number;
}

/**
 * Scenario Analysis Component
 *
 * Allows users to:
 * 1. Modify market parameters (volatility, time decay)
 * 2. See real-time pricing updates
 * 3. Analyze sensitivity across scenarios
 * 4. Compare different market conditions
 */
export function ScenarioAnalyzer() {
  const [baseInput, setBaseInput] = useState<ScenarioInput>({
    spot: 100,
    strike: 100,
    timeToMaturity: 1,
    volatility: 0.2,
    riskFreeRate: 0.05,
  });

  const [scenarios, setScenarios] = useState<ScenarioResult[]>([]);
  const [activeScenario, setActiveScenario] = useState<string | null>(null);

  // Simulated Black-Scholes calculation
  const blackScholes = (
    S: number,
    K: number,
    T: number,
    r: number,
    sigma: number
  ): { price: number; delta: number; vega: number; theta: number } => {
    const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / (sigma * Math.sqrt(T));
    const d2 = d1 - sigma * Math.sqrt(T);

    // Approximation of normal CDF using error function
    const normCdf = (x: number) => 0.5 * (1 + Math.tanh(0.7978845608 * (x + 0.044715 * x * x * x)));
    const normPdf = (x: number) => Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);

    const price = S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
    const delta = normCdf(d1);
    const vega = (S * normPdf(d1) * Math.sqrt(T)) / 100;
    const theta = ((-S * normPdf(d1) * sigma) / (2 * Math.sqrt(T)) - r * K * Math.exp(-r * T) * normCdf(d2)) / 365;

    return { price, delta, vega, theta };
  };

  const addScenario = (label: string, volatility: number, daysToMaturity: number) => {
    const T = daysToMaturity / 365;
    const { price, delta, vega, theta } = blackScholes(
      baseInput.spot,
      baseInput.strike,
      T,
      baseInput.riskFreeRate,
      volatility
    );

    const basePrice = blackScholes(
      baseInput.spot,
      baseInput.strike,
      baseInput.timeToMaturity,
      baseInput.riskFreeRate,
      baseInput.volatility
    ).price;

    const priceChangePercent = ((price - basePrice) / basePrice) * 100;

    const newScenario: ScenarioResult = {
      label,
      volatility,
      daysToMaturity,
      optionPrice: price,
      delta,
      vega,
      theta,
      priceChangePercent,
    };

    setScenarios([...scenarios, newScenario]);
    setActiveScenario(label);
  };

  const clearScenarios = () => {
    setScenarios([]);
    setActiveScenario(null);
  };

  // Pre-defined scenario sets
  const addVolatilityShock = () => {
    clearScenarios();
    addScenario('Vol Up +5%', baseInput.volatility + 0.05, baseInput.timeToMaturity * 365);
    addScenario('Vol Up +10%', baseInput.volatility + 0.1, baseInput.timeToMaturity * 365);
    addScenario('Vol Down -5%', Math.max(0.01, baseInput.volatility - 0.05), baseInput.timeToMaturity * 365);
    addScenario('Vol Down -10%', Math.max(0.01, baseInput.volatility - 0.1), baseInput.timeToMaturity * 365);
  };

  const addTimeDecay = () => {
    clearScenarios();
    addScenario('Today', baseInput.volatility, baseInput.timeToMaturity * 365);
    addScenario('1 Week', baseInput.volatility, Math.max(0, baseInput.timeToMaturity * 365 - 7));
    addScenario('1 Month', baseInput.volatility, Math.max(0, baseInput.timeToMaturity * 365 - 30));
    addScenario('3 Months', baseInput.volatility, Math.max(0, baseInput.timeToMaturity * 365 - 90));
  };

  const addStressTest = () => {
    clearScenarios();
    addScenario('Base Case', baseInput.volatility, baseInput.timeToMaturity * 365);
    addScenario('Vol +50% / Time -1mo', baseInput.volatility * 1.5, Math.max(0, baseInput.timeToMaturity * 365 - 30));
    addScenario('Vol -50% / Time -1mo', baseInput.volatility * 0.5, Math.max(0, baseInput.timeToMaturity * 365 - 30));
    addScenario('Vol +50% / Time -3mo', baseInput.volatility * 1.5, Math.max(0, baseInput.timeToMaturity * 365 - 90));
  };

  // Prepare data for visualization
  const chartData = scenarios.map((s) => ({
    name: s.label,
    price: parseFloat(s.optionPrice.toFixed(2)),
    change: parseFloat(s.priceChangePercent.toFixed(2)),
    vega: parseFloat(s.vega.toFixed(2)),
  }));

  return (
    <div className="space-y-6">
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-foreground">Scenario Analysis</CardTitle>
          <CardDescription>
            Analyze option prices across different market conditions
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Base Parameters */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <label className="text-sm font-medium text-muted-foreground">Spot Price</label>
              <div className="text-lg font-semibold text-foreground">${baseInput.spot}</div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Strike Price</label>
              <div className="text-lg font-semibold text-foreground">${baseInput.strike}</div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Time to Maturity</label>
              <div className="text-lg font-semibold text-foreground">{baseInput.timeToMaturity}y</div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Volatility</label>
              <div className="text-lg font-semibold text-foreground">{(baseInput.volatility * 100).toFixed(1)}%</div>
            </div>
            <div>
              <label className="text-sm font-medium text-muted-foreground">Risk-Free Rate</label>
              <div className="text-lg font-semibold text-foreground">{(baseInput.riskFreeRate * 100).toFixed(2)}%</div>
            </div>
          </div>

          {/* Scenario Generation Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Button
              onClick={addVolatilityShock}
              className="bg-primary hover:bg-primary/90 text-primary-foreground"
            >
              Volatility Scenarios
            </Button>
            <Button onClick={addTimeDecay} className="bg-secondary hover:bg-secondary/90 text-secondary-foreground">
              Time Decay Analysis
            </Button>
            <Button onClick={addStressTest} className="bg-accent hover:bg-accent/90 text-accent-foreground">
              Stress Test
            </Button>
          </div>

          {scenarios.length > 0 && (
            <Button onClick={clearScenarios} variant="outline" className="w-full bg-transparent">
              Clear All Scenarios
            </Button>
          )}

          {/* Scenario Results */}
          {scenarios.length > 0 && (
            <div className="space-y-6 mt-8">
              {/* Price Comparison Chart */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-4">Option Price by Scenario</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" style={{ fontSize: '12px' }} />
                    <YAxis stroke="var(--muted-foreground)" style={{ fontSize: '12px' }} />
                    <Tooltip
                      formatter={(value) => (typeof value === 'number' ? `$${value.toFixed(2)}` : value)}
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        border: '1px solid var(--border)',
                        borderRadius: '6px',
                      }}
                    />
                    <Bar dataKey="price" fill="var(--primary)" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Price Change Chart */}
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-4">Price Change from Base Case</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" style={{ fontSize: '12px' }} />
                    <YAxis stroke="var(--muted-foreground)" style={{ fontSize: '12px' }} />
                    <Tooltip
                      formatter={(value) => (typeof value === 'number' ? `${value.toFixed(2)}%` : value)}
                      contentStyle={{
                        backgroundColor: 'var(--card)',
                        border: '1px solid var(--border)',
                        borderRadius: '6px',
                      }}
                    />
                    <Bar
                      dataKey="change"
                      fill="var(--secondary)"
                      radius={[8, 8, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Detailed Results Table */}
              <div className="overflow-x-auto">
                <h3 className="text-sm font-semibold text-foreground mb-4">Detailed Scenario Metrics</h3>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-4 font-medium text-foreground">Scenario</th>
                      <th className="text-right py-2 px-4 font-medium text-foreground">Price</th>
                      <th className="text-right py-2 px-4 font-medium text-foreground">Change</th>
                      <th className="text-right py-2 px-4 font-medium text-foreground">Delta</th>
                      <th className="text-right py-2 px-4 font-medium text-foreground">Vega</th>
                      <th className="text-right py-2 px-4 font-medium text-foreground">Theta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {scenarios.map((scenario) => (
                      <tr
                        key={scenario.label}
                        className={`border-b border-border hover:bg-muted/50 cursor-pointer ${
                          activeScenario === scenario.label ? 'bg-muted' : ''
                        }`}
                        onClick={() => setActiveScenario(scenario.label)}
                      >
                        <td className="py-3 px-4 font-medium text-foreground">{scenario.label}</td>
                        <td className="py-3 px-4 text-right font-semibold text-primary">
                          ${scenario.optionPrice.toFixed(2)}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-medium ${
                            scenario.priceChangePercent > 0 ? 'text-green-600' : 'text-red-600'
                          }`}
                        >
                          {scenario.priceChangePercent > 0 ? '+' : ''}
                          {scenario.priceChangePercent.toFixed(2)}%
                        </td>
                        <td className="py-3 px-4 text-right text-muted-foreground">
                          {scenario.delta.toFixed(3)}
                        </td>
                        <td className="py-3 px-4 text-right text-muted-foreground">
                          {scenario.vega.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right text-muted-foreground">
                          {scenario.theta.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Key Insights */}
              <div className="bg-muted/50 border border-border rounded-lg p-4">
                <h3 className="text-sm font-semibold text-foreground mb-3">Scenario Insights</h3>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {scenarios.length > 0 && (
                    <>
                      <li>
                        Highest priced scenario: <span className="font-semibold text-foreground">
                          {
                            scenarios.reduce((max, s) => (s.optionPrice > max.optionPrice ? s : max)).label
                          }
                        </span>
                        {' '}(${scenarios.reduce((max, s) => (s.optionPrice > max.optionPrice ? s : max)).optionPrice.toFixed(2)})
                      </li>
                      <li>
                        Lowest priced scenario: <span className="font-semibold text-foreground">
                          {
                            scenarios.reduce((min, s) => (s.optionPrice < min.optionPrice ? s : min)).label
                          }
                        </span>
                        {' '}(${scenarios.reduce((min, s) => (s.optionPrice < min.optionPrice ? s : min)).optionPrice.toFixed(2)})
                      </li>
                      <li>
                        Average volatility sensitivity (Vega):
                        {' '}
                        <span className="font-semibold text-foreground">
                          ${(scenarios.reduce((sum, s) => sum + s.vega, 0) / scenarios.length).toFixed(2)}
                        </span>
                      </li>
                      <li>
                        Average time decay (Theta):
                        {' '}
                        <span className="font-semibold text-foreground">
                          ${(scenarios.reduce((sum, s) => sum + s.theta, 0) / scenarios.length).toFixed(4)}/day
                        </span>
                      </li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          )}

          {scenarios.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p className="text-sm">Click a scenario button above to start analyzing different market conditions</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
