'use client';

import React from "react"

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface OptionInputFormProps {
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

export default function OptionInputForm({
  onSubmit,
  isLoading,
}: OptionInputFormProps) {
  const [optionType, setOptionType] = useState<'call' | 'put'>('call');
  const [spotPrice, setSpotPrice] = useState('100');
  const [strikePrice, setStrikePrice] = useState('100');
  const [timeToMaturity, setTimeToMaturity] = useState('1');
  const [volatility, setVolatility] = useState('0.2');
  const [riskFreeRate, setRiskFreeRate] = useState('0.05');
  const [naturalLanguage, setNaturalLanguage] = useState('');
  const [activeTab, setActiveTab] = useState<'form' | 'nlp'>('form');

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    onSubmit({
      optionType,
      spotPrice: parseFloat(spotPrice),
      strikePrice: parseFloat(strikePrice),
      timeToMaturity: parseFloat(timeToMaturity),
      volatility: parseFloat(volatility),
      riskFreeRate: parseFloat(riskFreeRate),
      inputMethod: 'form',
    });
  };

  const handleNLPSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    onSubmit({
      naturalLanguageInput: naturalLanguage,
      inputMethod: 'nlp',
    });
  };

  return (
    <div className="space-y-4">
      {/* Tab Buttons */}
      <div className="flex gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('form')}
          className={`pb-2 px-1 font-medium text-sm transition-colors ${
            activeTab === 'form'
              ? 'text-primary border-b-2 border-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Structured Input
        </button>
        <button
          onClick={() => setActiveTab('nlp')}
          className={`pb-2 px-1 font-medium text-sm transition-colors ${
            activeTab === 'nlp'
              ? 'text-primary border-b-2 border-primary'
              : 'text-muted-foreground hover:text-foreground'
          }`}
        >
          Natural Language
        </button>
      </div>

      {/* Form Tab */}
      {activeTab === 'form' && (
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {/* Option Type */}
          <div>
            <Label className="mb-2 block text-sm font-medium text-foreground">
              Option Type
            </Label>
            <div className="flex gap-3">
              {['call', 'put'].map((type) => (
                <label key={type} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="optionType"
                    value={type}
                    checked={optionType === type}
                    onChange={(e) =>
                      setOptionType(e.target.value as 'call' | 'put')
                    }
                    className="h-4 w-4 border border-border bg-background text-primary accent-primary"
                  />
                  <span className="text-sm capitalize text-foreground">
                    {type}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Spot Price */}
          <div>
            <Label htmlFor="spotPrice" className="text-sm font-medium">
              Spot Price ($)
            </Label>
            <Input
              id="spotPrice"
              type="number"
              step="0.01"
              value={spotPrice}
              onChange={(e) => setSpotPrice(e.target.value)}
              className="mt-1"
              placeholder="100.00"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Current market price of the underlying asset
            </p>
          </div>

          {/* Strike Price */}
          <div>
            <Label htmlFor="strikePrice" className="text-sm font-medium">
              Strike Price ($)
            </Label>
            <Input
              id="strikePrice"
              type="number"
              step="0.01"
              value={strikePrice}
              onChange={(e) => setStrikePrice(e.target.value)}
              className="mt-1"
              placeholder="100.00"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Price at which the option can be exercised
            </p>
          </div>

          {/* Time to Maturity */}
          <div>
            <Label htmlFor="timeToMaturity" className="text-sm font-medium">
              Time to Maturity (Years)
            </Label>
            <Input
              id="timeToMaturity"
              type="number"
              step="0.01"
              value={timeToMaturity}
              onChange={(e) => setTimeToMaturity(e.target.value)}
              className="mt-1"
              placeholder="1.0"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Time until option expiration
            </p>
          </div>

          {/* Volatility */}
          <div>
            <Label htmlFor="volatility" className="text-sm font-medium">
              Volatility (σ)
            </Label>
            <div className="mt-1 flex items-center gap-3">
              <Input
                id="volatility"
                type="number"
                step="0.01"
                value={volatility}
                onChange={(e) => setVolatility(e.target.value)}
                className="flex-1"
                placeholder="0.20"
              />
              <span className="text-sm text-muted-foreground">
                {(parseFloat(volatility) * 100).toFixed(1)}%
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Historical or implied volatility
            </p>
          </div>

          {/* Risk-Free Rate */}
          <div>
            <Label htmlFor="riskFreeRate" className="text-sm font-medium">
              Risk-Free Rate
            </Label>
            <div className="mt-1 flex items-center gap-3">
              <Input
                id="riskFreeRate"
                type="number"
                step="0.001"
                value={riskFreeRate}
                onChange={(e) => setRiskFreeRate(e.target.value)}
                className="flex-1"
                placeholder="0.050"
              />
              <span className="text-sm text-muted-foreground">
                {(parseFloat(riskFreeRate) * 100).toFixed(2)}%
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Current risk-free interest rate
            </p>
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isLoading ? (
              <>
                <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Pricing...
              </>
            ) : (
              'Calculate Price'
            )}
          </Button>
        </form>
      )}

      {/* NLP Tab */}
      {activeTab === 'nlp' && (
        <form onSubmit={handleNLPSubmit} className="space-y-4">
          <div>
            <Label htmlFor="nlInput" className="text-sm font-medium">
              Describe Your Option
            </Label>
            <textarea
              id="nlInput"
              value={naturalLanguage}
              onChange={(e) => setNaturalLanguage(e.target.value)}
              className="mt-2 h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0"
              placeholder="E.g., 'Price a call option on Apple stock with spot price of $150, strike at $155, expiring in 3 months with 25% volatility'"
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Powered by LLM - describe your option in natural language and AI
              will parse the parameters
            </p>
          </div>

          <Button
            type="submit"
            disabled={isLoading || !naturalLanguage.trim()}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
          >
            {isLoading ? (
              <>
                <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Parsing...
              </>
            ) : (
              'Parse & Calculate'
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
