'use client';

import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  extractOptionParametersFromText,
  formatExtractedParameters,
  validateFinancialSense,
  type OptionParameters,
  type NLPParsingResult,
} from '@/lib/nlp-engine';

interface IntelligentInputParserProps {
  onParametersExtracted?: (params: OptionParameters) => void;
  isLoading?: boolean;
}

export default function IntelligentInputParser({
  onParametersExtracted,
  isLoading = false,
}: IntelligentInputParserProps) {
  const [naturalLanguageInput, setNaturalLanguageInput] = useState('');
  const [parsingResult, setParsingResult] = useState<NLPParsingResult | null>(null);
  const [financialWarnings, setFinancialWarnings] = useState<string[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleParse = async () => {
    if (!naturalLanguageInput.trim()) return;

    setIsProcessing(true);

    try {
      // Extract parameters using client-side NLP
      const result = extractOptionParametersFromText(naturalLanguageInput);
      setParsingResult(result);

      if (result.success && result.parameters) {
        // Validate financial sense
        const warnings = validateFinancialSense(result.parameters);
        setFinancialWarnings(warnings);

        // Callback with extracted parameters
        if (onParametersExtracted) {
          onParametersExtracted(result.parameters);
        }
      }
    } catch (error) {
      console.error('Parsing error:', error);
      setParsingResult({
        success: false,
        validationErrors: ['Failed to parse input. Please try again.'],
        suggestions: [],
        extractedFields: [],
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setNaturalLanguageInput('');
    setParsingResult(null);
    setFinancialWarnings([]);
  };

  const exampleQueries = [
    'Price a 6-month call option on AAPL with spot $180, strike $190, volatility 25%',
    '3-month put on SPY, underlying at $450, strike at $440, implied vol 20%',
    'Call option: current stock $100, strike $105, 1 year to expiry, 30% vol, 5% risk-free rate',
    'European put: 2 weeks to maturity, spot price $50, strike $45, volatility 35%',
  ];

  return (
    <div className="space-y-6">
      {/* Input Section */}
      <Card className="border-border bg-card p-6">
        <div className="mb-4">
          <h3 className="text-lg font-semibold text-foreground">Natural Language Input</h3>
          <p className="text-sm text-muted-foreground">
            Describe the option in plain English. The parser will extract parameters automatically.
          </p>
        </div>

        <div className="space-y-3">
          <Textarea
            placeholder="e.g., 'Price a 6-month call option on AAPL with spot price $180, strike $190, volatility 25%, and risk-free rate 5%'"
            value={naturalLanguageInput}
            onChange={(e) => setNaturalLanguageInput(e.target.value)}
            disabled={isProcessing || isLoading}
            className="min-h-24 font-mono text-sm"
          />

          <div className="flex gap-2">
            <Button
              onClick={handleParse}
              disabled={!naturalLanguageInput.trim() || isProcessing || isLoading}
              className="flex-1"
            >
              {isProcessing ? 'Parsing...' : 'Parse & Extract'}
            </Button>
            <Button
              onClick={handleClear}
              variant="outline"
              disabled={!naturalLanguageInput.trim()}
            >
              Clear
            </Button>
          </div>
        </div>

        {/* Example Queries */}
        <div className="mt-6 border-t border-border pt-6">
          <p className="mb-3 text-sm font-medium text-foreground">Example Queries:</p>
          <div className="flex flex-wrap gap-2">
            {exampleQueries.map((query, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setNaturalLanguageInput(query);
                  setParsingResult(null);
                  setFinancialWarnings([]);
                }}
                className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary transition-colors hover:bg-primary/20"
              >
                {query.substring(0, 40)}...
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Parsing Results */}
      {parsingResult && (
        <div className="space-y-4">
          {/* Success State */}
          {parsingResult.success && parsingResult.parameters && (
            <>
              <Card className="border-green-200/50 bg-green-50/50 p-6 dark:border-green-900/50 dark:bg-green-950/20">
                <div className="mb-4 flex items-center gap-2">
                  <svg
                    className="h-5 w-5 text-green-600 dark:text-green-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <h4 className="font-semibold text-green-900 dark:text-green-200">
                    Successfully Extracted Parameters
                  </h4>
                </div>

                <div className="mb-4 rounded bg-white/50 p-4 font-mono text-sm text-foreground dark:bg-black/20">
                  {formatExtractedParameters(parsingResult.parameters)}
                </div>

                {/* Extracted Fields Badges */}
                <div className="mb-4">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Extracted Fields:</p>
                  <div className="flex flex-wrap gap-2">
                    {parsingResult.parameters.extractedFields.map((field) => (
                      <Badge key={field} variant="outline">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Confidence Score */}
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-foreground">Confidence:</span>
                  <div className="flex-1 rounded-full bg-white/30 p-1">
                    <div
                      className="rounded-full bg-gradient-to-r from-green-400 to-green-600 p-1 transition-all"
                      style={{
                        width: `${parsingResult.parameters.confidence * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm font-semibold text-foreground">
                    {(parsingResult.parameters.confidence * 100).toFixed(0)}%
                  </span>
                </div>
              </Card>

              {/* Warnings Section */}
              {(parsingResult.parameters.warnings.length > 0 || financialWarnings.length > 0) && (
                <Alert className="border-yellow-500/30 bg-yellow-50/30 dark:bg-yellow-950/20">
                  <svg
                    className="h-4 w-4 text-yellow-700 dark:text-yellow-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <AlertDescription className="text-yellow-800 dark:text-yellow-200">
                    <ul className="space-y-1">
                      {[...parsingResult.parameters.warnings, ...financialWarnings].map(
                        (warning, idx) => (
                          <li key={idx} className="flex gap-2">
                            <span className="flex-shrink-0">•</span>
                            <span className="text-sm">{warning}</span>
                          </li>
                        )
                      )}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}

          {/* Error State */}
          {!parsingResult.success && (
            <div className="space-y-4">
              {parsingResult.validationErrors.length > 0 && (
                <Alert className="border-red-200/50 bg-red-50/50 dark:border-red-900/50 dark:bg-red-950/20">
                  <svg
                    className="h-4 w-4 text-red-600 dark:text-red-400"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <AlertDescription className="text-red-800 dark:text-red-200">
                    <ul className="space-y-1">
                      {parsingResult.validationErrors.map((error, idx) => (
                        <li key={idx} className="flex gap-2">
                          <span className="flex-shrink-0">•</span>
                          <span className="text-sm">{error}</span>
                        </li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {parsingResult.suggestions.length > 0 && (
                <Card className="border-blue-200/50 bg-blue-50/50 p-4 dark:border-blue-900/50 dark:bg-blue-950/20">
                  <p className="mb-2 text-sm font-medium text-blue-900 dark:text-blue-200">
                    Suggestions to improve parsing:
                  </p>
                  <ul className="space-y-1">
                    {parsingResult.suggestions.map((suggestion, idx) => (
                      <li key={idx} className="flex gap-2 text-sm text-blue-800 dark:text-blue-300">
                        <span className="flex-shrink-0">→</span>
                        <span>{suggestion}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}

              {/* Show raw extraction for debugging */}
              {parsingResult.extractedFields.length > 0 && (
                <Card className="border-border bg-background/50 p-4">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Partially Extracted Fields:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {parsingResult.extractedFields.map((field) => (
                      <Badge key={field} variant="secondary">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}
        </div>
      )}

      {/* Parser Info */}
      <Card className="border-border/50 bg-background/30 p-4">
        <p className="text-xs text-muted-foreground">
          The parser uses advanced NLP pattern matching to extract option parameters from natural
          language. It recognizes common financial terminology, abbreviations, and formats. For
          best results, include spot price, strike price, time to maturity, and volatility.
        </p>
      </Card>
    </div>
  );
}
