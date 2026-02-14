# Intelligent Option Pricing Platform

A sophisticated fintech dashboard for professional option valuation, powered by Monte Carlo simulation, deep learning models, and LLM-based financial reasoning.

## Features

### Core Functionality
- **Dual Input Methods**
  - Structured parameter form for precise option specifications
  - Natural language input powered by LLM for conversational pricing

- **Advanced Pricing Methods**
  - Monte Carlo simulation with configurable paths and steps
  - Deep learning model validation
  - Black-Scholes analytical framework
  - Cross-method consensus validation

- **Professional Visualization**
  - Monte Carlo price path trajectories with confidence bands
  - Terminal payoff distribution histogram
  - Valuation method comparison charts
  - Real-time statistics and metrics

- **Financial Explainability**
  - Plain-English LLM-generated explanations
  - Greeks sensitivity analysis (Delta, Gamma, Vega, Theta, Rho)
  - Risk factor breakdown
  - Model confidence metrics

## Technology Stack

### Frontend
- **Framework**: Next.js 16 with App Router
- **Styling**: Tailwind CSS v4
- **Charts**: Recharts for data visualization
- **State Management**: React hooks with SWR-ready architecture
- **UI Components**: shadcn/ui

### Backend Integration
- **API Communication**: Fetch with typed endpoints
- **Server Actions**: Ready for Next.js integration
- **Error Handling**: Comprehensive try-catch with user-friendly messages

## Project Structure

```
├── app/
│   ├── layout.tsx              # Root layout with metadata
│   ├── page.tsx                # Home page
│   ├── globals.css             # Design tokens & Tailwind config
│
├── components/
│   ├── option-pricing-dashboard.tsx    # Main orchestrator
│   ├── option-input-form.tsx           # Input interface with NLP tab
│   ├── pricing-results.tsx             # Price display & confidence
│   ├── visualization-dashboard.tsx     # Charts & distributions
│   ├── explainability-panel.tsx        # LLM explanations & Greeks
│   └── ui/                             # shadcn components
│
├── services/
│   └── pricing-api.ts          # Backend API client
│
├── hooks/
│   └── use-pricing.ts          # State management hook
│
├── docs/
│   ├── API_INTEGRATION.md      # Frontend-backend integration guide
│   └── BACKEND_IMPLEMENTATION.md # FastAPI reference implementation
│
└── README.md
```

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repo-url>
   cd option-pricing-platform
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env.local
   ```
   
   Update `NEXT_PUBLIC_API_URL` to point to your FastAPI backend:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Open browser**
   ```
   http://localhost:3000
   ```

## Backend Setup

The platform requires a FastAPI backend. See [BACKEND_IMPLEMENTATION.md](./docs/BACKEND_IMPLEMENTATION.md) for detailed setup instructions.

Quick start:
```bash
# In separate directory
pip install fastapi uvicorn numpy scipy scikit-learn
uvicorn app.main:app --reload --port 8000
```

## API Integration

### Using the Pricing Hook

```typescript
import { usePricing } from '@/hooks/use-pricing';

export default function MyComponent() {
  const { pricingData, loading, error, priceOption } = usePricing();

  const handlePrice = async () => {
    await priceOption({
      optionType: 'call',
      spotPrice: 100,
      strikePrice: 105,
      timeToMaturity: 0.25,
      volatility: 0.25,
      riskFreeRate: 0.05,
    });
  };

  return (
    <div>
      <button onClick={handlePrice} disabled={loading}>
        Price Option
      </button>
      {pricingData && <p>Price: ${pricingData.optionPrice}</p>}
    </div>
  );
}
```

### Direct API Usage

```typescript
import { pricingAPI } from '@/services/pricing-api';

const result = await pricingAPI.priceOption({
  optionType: 'call',
  spotPrice: 100,
  strikePrice: 100,
  timeToMaturity: 1,
  volatility: 0.2,
  riskFreeRate: 0.05,
});
```

For complete API documentation, see [API_INTEGRATION.md](./docs/API_INTEGRATION.md).

## Design System

The platform uses a professional fintech color palette with semantic design tokens:

- **Primary**: Deep Blue (trust, stability) - `oklch(0.35 0.15 260)`
- **Secondary**: Teal (insight, accuracy) - `oklch(0.5 0.12 200)`
- **Accent**: Cyan (action, emphasis) - `oklch(0.6 0.15 180)`
- **Neutrals**: Gray scale for hierarchy and readability

Design tokens are defined in `app/globals.css` and support both light and dark modes.

## Features Deep Dive

### 1. Option Input Form
- Radio buttons for Call/Put selection
- Numerical inputs for all parameters (Spot, Strike, Time, Vol, Rate)
- Real-time percentage display for volatility and rates
- Natural language tab for conversational input
- Form validation and error messaging

### 2. Pricing Results
- Large, prominent price display in primary color
- 95% confidence interval with visual bar
- Method badges showing active pricing engines
- Clean, scannable layout

### 3. Visualizations
- **Monte Carlo Paths**: Mean path with min/max confidence bands
- **Payoff Distribution**: Histogram of terminal payoffs
- **Method Comparison**: Bar chart comparing pricing approaches
- Interactive Recharts with custom tooltips

### 4. Explainability Panel
- Plain-English explanation of valuation
- Greeks with mathematical notation:
  - Vega (volatility sensitivity)
  - Theta (time decay)
  - Delta (directional sensitivity)
- Color-coded risk factor cards
- Methodology explanation with confidence metrics

## Styling Guidelines

### Tailwind Classes
- Use semantic classes: `bg-primary`, `text-foreground`, `border-border`
- Responsive prefixes: `md:grid-cols-2`, `lg:gap-8`
- Flexbox for layouts: `flex items-center justify-between`
- Consistent spacing scale: `p-4`, `gap-6`, `mx-2`

### Component Patterns
- All components use semantic HTML with proper ARIA attributes
- Dark mode support via CSS custom properties
- Responsive mobile-first design
- Accessible color contrast ratios

## Performance Optimization

- Client-side components with `'use client'` directive where needed
- Server-side API communication through services layer
- Efficient state management with React hooks
- Chart optimization with controlled re-renders
- CSS-based animations for smooth UX

## Error Handling

The platform includes comprehensive error handling:

```typescript
try {
  const result = await pricingAPI.priceOption(request);
} catch (error) {
  // Error displayed in UI with helpful message
  // LLM can generate user-friendly explanations
}
```

## Deployment

### Vercel Deployment

```bash
# Connect to Vercel
vercel link

# Set environment variables
vercel env add NEXT_PUBLIC_API_URL

# Deploy
vercel --prod
```

### Self-Hosted Deployment

```bash
# Build
npm run build

# Start production server
npm start
```

## Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm start            # Start production server
npm run lint         # Run ESLint
npm run type-check   # Run TypeScript type checking
```

### Component Development

All components are self-contained and can be developed independently:

```bash
# Test individual components with mock data in the dashboard
# Edit /components/option-pricing-dashboard.tsx to adjust mock pricing data
```

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## Future Enhancements

- [ ] Real-time market data integration
- [ ] Portfolio risk analysis
- [ ] Advanced Greeks visualization (Greeks surface plots)
- [ ] Historical volatility analysis
- [ ] Option chain comparisons
- [ ] User authentication and saved analyses
- [ ] Export/sharing capabilities
- [ ] Mobile app (React Native)

## Documentation

- [API Integration Guide](./docs/API_INTEGRATION.md) - Frontend-backend communication
- [Backend Implementation](./docs/BACKEND_IMPLEMENTATION.md) - FastAPI reference
- [Component Overview](#features-deep-dive) - UI component documentation

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For issues, questions, or suggestions:
1. Check existing GitHub issues
2. Create a new issue with detailed description
3. Contact the development team

## Acknowledgments

Built with modern fintech and AI/ML best practices, leveraging:
- Black-Scholes option pricing theory
- Monte Carlo simulation methods
- Deep learning model validation
- LLM-powered financial explanation

---

**Version**: 1.0.0  
**Last Updated**: 2026-02-01  
**Status**: Production Ready
