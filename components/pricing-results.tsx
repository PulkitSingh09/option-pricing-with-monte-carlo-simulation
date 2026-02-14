'use client';

import { Card } from '@/components/ui/card';

interface PricingData {
  optionPrice: number;
  method: 'monte-carlo' | 'deep-learning' | 'both';
  confidenceInterval?: [number, number];
}

interface PricingResultsProps {
  data: PricingData;
  isLoading: boolean;
}

export default function PricingResults({
  data,
  isLoading,
}: PricingResultsProps) {
  return (
    <Card className="border-border bg-gradient-to-br from-card to-card/95 p-6">
      <div className="space-y-6">
        {/* Main Price Display */}
        <div className="border-b border-border/30 pb-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Option Price
          </p>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-bold text-primary">
              ${data.optionPrice.toFixed(2)}
            </span>
            <span className="text-lg text-muted-foreground">{data.method}</span>
          </div>
        </div>

        {/* Confidence Interval */}
        {data.confidenceInterval && (
          <div className="rounded-lg bg-secondary/10 p-4">
            <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">
              95% Confidence Interval (Monte Carlo)
            </p>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-foreground">Lower Bound</span>
                <span className="font-semibold text-secondary">
                  ${data.confidenceInterval[0].toFixed(2)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-secondary to-accent"
                  style={{
                    width: `${
                      ((data.optionPrice - data.confidenceInterval[0]) /
                        (data.confidenceInterval[1] -
                          data.confidenceInterval[0])) *
                      100
                    }%`,
                  }}
                />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-foreground">Upper Bound</span>
                <span className="font-semibold text-accent">
                  ${data.confidenceInterval[1].toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Method Badges */}
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Valuation Methods
          </p>
          <div className="flex flex-wrap gap-2">
            <div className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1.5">
              <div className="h-2 w-2 rounded-full bg-primary mr-2" />
              <span className="text-xs font-medium text-primary">
                Monte Carlo
              </span>
            </div>
            <div className="inline-flex items-center rounded-full bg-accent/10 px-3 py-1.5">
              <div className="h-2 w-2 rounded-full bg-accent mr-2" />
              <span className="text-xs font-medium text-accent">
                Deep Learning
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
