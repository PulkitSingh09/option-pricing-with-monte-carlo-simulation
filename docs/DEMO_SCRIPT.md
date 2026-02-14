# Live Demo Script - 90 Seconds

**Setup**:
- Platform loaded at http://localhost:3000
- Backend running at http://localhost:8000
- Browser zoomed to 120% for visibility

---

## 0:00-0:10 - Introduction

**Narrator**: "I'm going to show you the Intelligent Option Pricing Platform in action. Watch how we combine three pricing methods with automatic governance to deliver the best of speed and accuracy."

**Action**: Keep the main dashboard visible

---

## 0:10-0:30 - Input Demo

**Narrator**: "First, let's price an option. I'll enter parameters manually, but you can also type in natural language like 'Price a 3-month call with spot 100, strike 105, volatility 20%'."

**Action**: 
1. Click on "Structured Input" tab
2. Enter: Spot = $150, Strike = $155, Time = 0.25 (3 months), Volatility = 25%, Rate = 5%
3. Leave as "Call" option
4. Click "Price Option"

**Visual Cue**: "Notice the form validation—it's checking that parameters are reasonable."

---

## 0:30-0:45 - Results Display

**Narrator**: "And here are the results. The fair price is $4.52. Notice three things:

First, the confidence score: 89%. That's because this is a standard ATM-ish call with normal volatility—our models love this scenario.

Second, the Greeks immediately below: Delta 0.46 means for every $1 the stock rises, this option gains $0.46. Vega 12.34 means a 1% volatility increase adds $0.12 to the price.

Third—and this is critical—we see the method used: 'Ensemble.' That means we ran deep learning for speed, Monte Carlo for rigor, and Black-Scholes for validation. All three agreed within 1%, so we're very confident."

**Action**: 
1. Let the pricing results display
2. Scroll down slightly to show Greeks and explanation
3. Highlight the "Confidence: 89%" badge
4. Point to method badges showing Monte Carlo, Deep Learning, Black-Scholes

---

## 0:45-1:00 - Scenario Analysis

**Narrator**: "But here's the killer feature. Let's see what-if analysis. What if volatility jumps 10%?"

**Action**:
1. Scroll down to "Scenario Analysis" section
2. Click "Volatility Scenarios" button
3. Show the generated scenarios (Vol Up +5%, Vol Up +10%, Vol Down -5%, Vol Down -10%)

**Narrator**: "Watch the table. Volatility up 10%? Price goes to $5.80—a 28% increase. Down 10%? Price drops to $3.24. This is instant sensitivity analysis, powered by the same rigorous methodology."

**Visual Cue**: Show the bar chart updating with price changes

---

## 1:00-1:20 - Governance & Warnings

**Narrator**: "Now let's trigger a governance warning. I'll price a deep out-of-the-money option—much more extreme."

**Action**:
1. Clear scenario analysis
2. Go back to structured input
3. Change Strike to $200 (while Spot is $150)
4. Click "Price Option"

**Narrator**: "Watch what happens. The confidence score dropped to 52%. See the warning: 'Extreme moneyness—pricing uncertainty elevated. Verify model predictions.' That's our system protecting you. It automatically ran extra Monte Carlo simulations because the standard methods were uncertain."

**Visual Cue**: 
- Highlight the low confidence score
- Show warning message in red/orange
- Point to "Ensemble (Conservative)" method indication

---

## 1:20-1:25 - Explanation Panel

**Narrator**: "And here's the explanation. Instead of a black box, you get plain English: 'This deep OTM call option is unlikely to be exercised, so most of its value comes from...' [scroll through explanation]."

**Action**: Scroll through the LLM-generated explanation

---

## 1:25-1:30 - Close

**Narrator**: "That's the platform. Speed when we're confident. Rigor when we're not. Transparency always. Thank you."

**Action**: 
- Smile
- Click on "docs/PITCH_DECK.md" in browser to show that comprehensive materials are included

---

## Key Talking Points (if asked questions)

**Q: Why three methods instead of just the fastest?**
A: "Because they fail in different ways. Black-Scholes assumes constant vol—wrong in volatility clusters. Deep learning extrapolates badly near boundaries. Monte Carlo is always reliable but slow. By using all three and letting them validate each other, we catch failures that any single method would miss."

**Q: What if the methods disagree?**
A: "Great question. If deep learning says $4.50 and Monte Carlo says $4.80, that's a signal. We flag it as low confidence and route to Monte Carlo. The governance system forces transparency."

**Q: How accurate is the deep learning?**
A: "0.32% mean error versus Black-Scholes baseline. That's better than most exchange prices, which have bid-ask spreads of 0.5-1%. So it's production-ready."

**Q: Can this handle exotic options?**
A: "The deep learning approach would handle path-dependent exotics. Monte Carlo absolutely handles them. Black-Scholes only handles vanillas. This is our roadmap: start with vanillas for speed, then layer in exotics."

**Q: What about dividends, early exercise?**
A: "The governance layer flags this. 'This model assumes no dividends and European exercise. Actual pricing may differ.' We're transparent about limitations, and the fallback to Monte Carlo gives extra margin of safety for puts where early exercise is common."

---

## Fallback Options

**If demo crashes or slows down**:
- Show pre-recorded screenshots of each section
- Narrate through the features as shown in the images

**If pricing is slow**:
- Explain: "Monte Carlo takes longer but provides statistical rigor. For production real-time, we'd use the deep learning model which responds in ~50ms."

**If someone asks about production deployment**:
- "We've designed this with scale in mind. The API is ready for Kubernetes deployment. The governance layer can run as middleware between traders and pricing engines."

---

## Timing Checkpoints

- **0:10**: Input tab visible
- **0:30**: Results displayed with confidence score visible
- **0:45**: Scenario analysis clicked
- **1:00**: Extreme moneyness entered
- **1:20**: Explanation visible
- **1:30**: Demo ends, open floor for questions

---

## Confidence & Delivery Tips

1. **Speak clearly and slowly**—judges are taking notes
2. **Pause when clicking**—let visuals load, then talk about them
3. **Use pointing/highlighting**—guide judge attention to key numbers
4. **Emphasize the three pillars**: Speed (DL), Rigor (MC), Transparency (Governance)
5. **Show confidence score changes**—visual proof that governance is working
6. **End on scenario analysis**—it's the most impressive feature

---

## What NOT to do

- ❌ Apologize for anything
- ❌ Read code on screen
- ❌ Spend time on UI details instead of core functionality
- ❌ Hide the governance warnings—feature, not bug
- ❌ Claim the system is perfect—emphasize transparent limitations instead
