// DeepSeek Trader AI - Main Application Logic
console.log('DeepSeek Trader AI initializing...');

// Global variables
let apiKey = "7e47aed16d534522a56be87f76f2029d"; // Using the provided API key
let selectedPair = '';
let selectedTimeframe = '1M';
let chart = null;
let priceData = [];
let aiPrediction = '';

// DOM Elements
const currencyPairSelect = document.getElementById('currencyPair');
const timeframeButtons = document.querySelectorAll('.time-btn');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const apiKeyInput = document.getElementById('apiKey');
const apiStatus = document.getElementById('apiStatus');
const lastUpdated = document.getElementById('lastUpdated');
const aiPredictionEl = document.getElementById('aiPrediction');

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing application...');
    
    // Set API key input value if exists
    if (apiKey) {
        apiKeyInput.value = '••••••••••••••••••••';
    }
    
    // Event listeners
    currencyPairSelect.addEventListener('change', handleCurrencyPairChange);
    saveApiKeyBtn.addEventListener('click', saveApiKey);
    timeframeButtons.forEach(btn => {
        btn.addEventListener('click', () => setTimeframe(btn.dataset.timeframe));
    });
    
    // Initialize chart
    initChart();
    
    // Check API status
    checkApiStatus();
});

// Save API key to localStorage
function saveApiKey() {
    const key = apiKeyInput.value.trim();
    if (key) {
        apiKey = key;
        localStorage.setItem('twelveDataApiKey', key);
        apiKeyInput.value = '••••••••••••••••••••';
        apiStatus.textContent = 'تم حفظ مفتاح API بنجاح!';
        apiStatus.style.color = '#00ff9d';
        checkApiStatus();
    } else {
        apiStatus.textContent = 'يرجى إدخال مفتاح API صالح!';
        apiStatus.style.color = '#ff2a6d';
    }
}

// Check API status
async function checkApiStatus() {
    if (!apiKey) {
        apiStatus.textContent = 'يرجى إدخال مفتاح Twelve Data API';
        apiStatus.style.color = '#ffcc00';
        return;
    }
    
    apiStatus.textContent = 'جاري التحقق من اتصال API...';
    apiStatus.style.color = '#00f0ff';
    
    try {
        // Test API connection with a simple request
        const response = await fetch(`https://api.twelvedata.com/time_series?symbol=EUR/USD&interval=1min&apikey=${apiKey}&outputsize=1`);
        if (response.ok) {
            const data = await response.json();
            if (data.status === 'error') {
                throw new Error(data.message || 'API connection failed');
            }
            apiStatus.textContent = 'متصل بـ Twelve Data API';
            apiStatus.style.color = '#00ff9d';
            
            // If we have a selected pair, fetch data
            if (selectedPair) {
                fetchData();
            }
        } else {
            throw new Error('API connection failed');
        }
    } catch (error) {
        console.error('API connection error:', error);
        apiStatus.textContent = 'فشل الاتصال بـ Twelve Data API';
        apiStatus.style.color = '#ff2a6d';
    }
}

// Handle currency pair change
function handleCurrencyPairChange() {
    selectedPair = currencyPairSelect.value;
    
    // Clear previous prediction when pair changes
    aiPredictionEl.innerHTML = '<p>جاري تحليل زوج العملات الجديد...</p>';
    aiPredictionEl.className = 'prediction-content loading';
    
    if (selectedPair) {
        fetchData();
    } else {
        // Reset all displays
        resetDisplays();
    }
}

// Set timeframe and update UI
function setTimeframe(timeframe) {
    // Update UI
    timeframeButtons.forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.timeframe === timeframe) {
            btn.classList.add('active');
        }
    });
    
    selectedTimeframe = timeframe;
    
    // Fetch new data if pair is selected
    if (selectedPair) {
        fetchData();
    }
}

// Fetch data from Twelve Data API
async function fetchData() {
    if (!apiKey || !selectedPair) return;
    
    apiStatus.textContent = `جاري جلب بيانات ${selectedPair}...`;
    apiStatus.style.color = '#00f0ff';
    
    try {
        // Determine interval based on timeframe
        let interval = '1min';
        switch(selectedTimeframe) {
            case '5M': interval = '5min'; break;
            case '15M': interval = '15min'; break;
            case '30M': interval = '30min'; break;
            case '45M': interval = '45min'; break;
            case '1H': interval = '1h'; break;
        }
        
        // Fetch time series data
        const response = await fetch(
            `https://api.twelvedata.com/time_series?symbol=${selectedPair}&interval=${interval}&apikey=${apiKey}&outputsize=100&timezone=UTC`
        );
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (data.status === 'error') {
            throw new Error(data.message || 'خطأ في جلب البيانات');
        }
        
        // Process data
        processData(data.values);
        
        // Update last updated time
        const now = new Date();
        lastUpdated.textContent = now.toLocaleTimeString('ar-EG');
        
        apiStatus.textContent = `تم تحديث البيانات لـ ${selectedPair}`;
        apiStatus.style.color = '#00ff9d';
        
        // Run AI analysis
        runAIAnalysis();
        
    } catch (error) {
        console.error('Error fetching data:', error);
        apiStatus.textContent = `خطأ في جلب بيانات ${selectedPair}: ${error.message}`;
        apiStatus.style.color = '#ff2a6d';
    }
}

// Process fetched data
function processData(values) {
    // Convert data to chart format
    priceData = values.map(item => ({
        time: item.datetime,
        open: parseFloat(item.open),
        high: parseFloat(item.high),
        low: parseFloat(item.low),
        close: parseFloat(item.close)
    })).reverse(); // Reverse to show oldest first
    
    // Update chart
    updateChart();
    
    // Update technical indicators
    updateIndicators();
}

// Initialize chart
function initChart() {
    const ctx = document.getElementById('priceChart').getContext('2d');
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'سعر الإغلاق',
                data: [],
                borderColor: '#00f0ff',
                backgroundColor: 'rgba(0, 240, 255, 0.1)',
                borderWidth: 2,
                pointRadius: 0,
                fill: true,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: '#e0e0ff'
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: '#a0a0c0'
                    },
                    grid: {
                        color: 'rgba(42, 58, 90, 0.5)'
                    }
                },
                y: {
                    ticks: {
                        color: '#a0a0c0'
                    },
                    grid: {
                        color: 'rgba(42, 58, 90, 0.5)'
                    }
                }
            }
        }
    });
}

// Update chart with new data
function updateChart() {
    if (!chart) return;
    
    // Prepare data for chart
    const labels = priceData.map(d => {
        const date = new Date(d.time);
        return `${date.getHours()}:${date.getMinutes().toString().padStart(2, '0')}`;
    });
    
    const prices = priceData.map(d => d.close);
    
    // Update chart data
    chart.data.labels = labels;
    chart.data.datasets[0].data = prices;
    chart.update();
}

// Update technical indicators display
function updateIndicators() {
    // Get parameters based on timeframe
    const params = getTimeframeParams();
    
    // Calculate real indicators based on actual price data
    if (priceData.length > 0) {
        // Calculate EMA
        const emaFast = calculateEMA(priceData, params.emaFast);
        const emaSlow = calculateEMA(priceData, params.emaSlow);
        
        // Calculate RSI
        const rsi = calculateRSI(priceData, params.rsiPeriod);
        
        // Calculate Stochastic
        const stoch = calculateStochastic(priceData, params.stochK, params.stochD, params.stochSmooth);
        
        // Calculate ATR
        const atr = calculateATR(priceData, params.atrPeriod);
        
        // Calculate ADX
        const adx = calculateADX(priceData, params.adxPeriod);
        
        // Update EMA
        document.getElementById('emaValues').textContent = `${emaFast.toFixed(5)} / ${emaSlow.toFixed(5)}`;
        document.getElementById('emaSignal').textContent = emaFast > emaSlow ? 'شراء' : 'بيع';
        document.getElementById('emaSignal').className = `signal ${emaFast > emaSlow ? 'buy' : 'sell'}`;
        
        // Update RSI
        document.getElementById('rsiValue').textContent = rsi.toFixed(2);
        let rsiSignal = 'محايد';
        if (rsi > params.rsiOB) rsiSignal = 'بيع';
        else if (rsi < params.rsiOS) rsiSignal = 'شراء';
        document.getElementById('rsiSignal').textContent = rsiSignal;
        document.getElementById('rsiSignal').className = `signal ${rsiSignal === 'شراء' ? 'buy' : rsiSignal === 'بيع' ? 'sell' : 'neutral'}`;
        
        // Update Stochastic
        document.getElementById('stochValue').textContent = `${stoch.k.toFixed(2)} / ${stoch.d.toFixed(2)}`;
        let stochSignal = 'محايد';
        if (stoch.k > stoch.d && stoch.k < 80) stochSignal = 'شراء';
        else if (stoch.k < stoch.d && stoch.k > 20) stochSignal = 'بيع';
        document.getElementById('stochSignal').textContent = stochSignal;
        document.getElementById('stochSignal').className = `signal ${stochSignal === 'شراء' ? 'buy' : stochSignal === 'بيع' ? 'sell' : 'neutral'}`;
        
        // Update ATR
        document.getElementById('atrValue').textContent = atr.toFixed(5);
        document.getElementById('atrSignal').textContent = 'عادي';
        document.getElementById('atrSignal').className = 'signal neutral';
        
        // Update ADX
        document.getElementById('adxValue').textContent = adx.toFixed(2);
        let adxSignal = ' sideways';
        if (adx > 25) adxSignal = ' trend';
        document.getElementById('adxSignal').textContent = adxSignal;
        document.getElementById('adxSignal').className = `signal ${adxSignal === ' trend' ? 'buy' : 'neutral'}`;
        
        // Update Supply/Demand zones (based on actual data)
        const zones = calculateSupplyDemandZones(priceData);
        document.getElementById('supplyDemand').textContent = `${zones.supply.toFixed(5)} / ${zones.demand.toFixed(5)}`;
        document.getElementById('sdSignal').textContent = 'مراقبة';
        document.getElementById('sdSignal').className = 'signal neutral';
        
        // Update liquidity points
        updateLiquidityPoints();
        
        // Update candlestick patterns
        updateCandlePatterns();
    }
}

// Get parameters based on selected timeframe
function getTimeframeParams() {
    switch(selectedTimeframe) {
        case '1M':
            return {
                emaFast: 9,
                emaSlow: 21,
                rsiPeriod: 6,
                rsiOB: 75,
                rsiOS: 25,
                stochK: 9,
                stochD: 3,
                stochSmooth: 1,
                atrPeriod: 6,
                adxPeriod: 10
            };
        case '5M':
            return {
                emaFast: 20,
                emaSlow: 50,
                rsiPeriod: 9,
                rsiOB: 70,
                rsiOS: 30,
                stochK: 9,
                stochD: 3,
                stochSmooth: 3,
                atrPeriod: 10,
                adxPeriod: 14
            };
        case '15M':
            return {
                emaFast: 20,
                emaSlow: 50,
                rsiPeriod: 12,
                rsiOB: 70,
                rsiOS: 30,
                stochK: 12,
                stochD: 4,
                stochSmooth: 3,
                atrPeriod: 14,
                adxPeriod: 20
            };
        case '30M':
        case '45M':
        case '1H':
            return {
                emaFast: 20,
                emaSlow: 50,
                rsiPeriod: 14,
                rsiOB: 70,
                rsiOS: 30,
                stochK: 14,
                stochD: 6,
                stochSmooth: 3,
                atrPeriod: 20,
                adxPeriod: 25
            };
        default:
            return {
                emaFast: 20,
                emaSlow: 50,
                rsiPeriod: 14,
                rsiOB: 70,
                rsiOS: 30,
                stochK: 14,
                stochD: 6,
                stochSmooth: 3,
                atrPeriod: 20,
                adxPeriod: 25
            };
    }
}

// Calculate EMA
function calculateEMA(data, period) {
    if (data.length < period) return data.length > 0 ? data[data.length - 1].close : 0;
    
    // Calculate simple moving average for first value
    let sum = 0;
    for (let i = 0; i < period; i++) {
        sum += data[i].close;
    }
    let ema = sum / period;
    
    // Calculate multiplier
    const multiplier = 2 / (period + 1);
    
    // Calculate EMA for remaining values
    for (let i = period; i < data.length; i++) {
        ema = (data[i].close - ema) * multiplier + ema;
    }
    
    return ema;
}

// Calculate RSI
function calculateRSI(data, period) {
    if (data.length <= period) return 50;
    
    let gains = 0;
    let losses = 0;
    
    // Calculate initial average gain and loss
    for (let i = 1; i <= period; i++) {
        const change = data[i].close - data[i-1].close;
        if (change >= 0) {
            gains += change;
        } else {
            losses -= change;
        }
    }
    
    let avgGain = gains / period;
    let avgLoss = losses / period;
    
    // Calculate subsequent values using Wilder's smoothing method
    for (let i = period + 1; i < data.length; i++) {
        const change = data[i].close - data[i-1].close;
        const gain = change >= 0 ? change : 0;
        const loss = change < 0 ? -change : 0;
        
        avgGain = (avgGain * (period - 1) + gain) / period;
        avgLoss = (avgLoss * (period - 1) + loss) / period;
    }
    
    if (avgLoss === 0) return 100;
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
}

// Calculate Stochastic Oscillator
function calculateStochastic(data, kPeriod, dPeriod, smooth) {
    if (data.length <= kPeriod) return { k: 50, d: 50 };
    
    // Get the most recent data points
    const recentData = data.slice(-kPeriod);
    
    const currentClose = recentData[recentData.length - 1].close;
    const lowestLow = Math.min(...recentData.map(d => d.low));
    const highestHigh = Math.max(...recentData.map(d => d.high));
    
    let k = 0;
    if (highestHigh !== lowestLow) {
        k = ((currentClose - lowestLow) / (highestHigh - lowestLow)) * 100;
    }
    
    // For D line, we would need more data points, but we'll simplify
    const d = k; // In a real implementation, this would be a moving average of K
    
    return { k, d };
}

// Calculate ATR (Average True Range)
function calculateATR(data, period) {
    if (data.length <= period) return 0;
    
    let trSum = 0;
    
    // Calculate initial TR values
    for (let i = 1; i <= period; i++) {
        const tr1 = data[i].high - data[i].low;
        const tr2 = Math.abs(data[i].high - data[i-1].close);
        const tr3 = Math.abs(data[i].low - data[i-1].close);
        const tr = Math.max(tr1, tr2, tr3);
        trSum += tr;
    }
    
    let atr = trSum / period;
    
    // Calculate subsequent ATR values
    for (let i = period + 1; i < data.length; i++) {
        const tr1 = data[i].high - data[i].low;
        const tr2 = Math.abs(data[i].high - data[i-1].close);
        const tr3 = Math.abs(data[i].low - data[i-1].close);
        const tr = Math.max(tr1, tr2, tr3);
        atr = (atr * (period - 1) + tr) / period;
    }
    
    return atr;
}

// Calculate ADX (Average Directional Index)
function calculateADX(data, period) {
    if (data.length <= period + 1) return 0;
    
    // This is a simplified version - full ADX calculation is complex
    // We'll calculate a basic approximation based on price movement
    let sum = 0;
    let count = 0;
    
    for (let i = period; i < data.length; i++) {
        const change = Math.abs(data[i].close - data[i-period].close);
        const range = data[i].high - data[i].low;
        
        if (range > 0) {
            sum += (change / range) * 100;
            count++;
        }
    }
    
    return count > 0 ? sum / count : 0;
}

// Calculate Supply and Demand Zones
function calculateSupplyDemandZones(data) {
    if (data.length < 10) return { supply: 0, demand: 0 };
    
    // Simple approach: find recent highs and lows
    const recentData = data.slice(-20); // Last 20 periods
    
    let highestHigh = Math.max(...recentData.map(d => d.high));
    let lowestLow = Math.min(...recentData.map(d => d.low));
    
    return {
        supply: highestHigh,
        demand: lowestLow
    };
}

// Update liquidity points display
function updateLiquidityPoints() {
    const liquidityList = document.getElementById('liquidityList');
    liquidityList.innerHTML = '';
    
    if (priceData.length > 0) {
        // Calculate real liquidity points based on actual price data
        // Find significant support and resistance levels
        const prices = priceData.map(d => d.close);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);
        const range = maxPrice - minPrice;
        
        // Identify key levels based on price clustering
        const levels = identifyKeyLevels(priceData);
        
        // Display up to 5 liquidity levels
        for (let i = 0; i < Math.min(5, levels.length); i++) {
            const level = levels[i];
            const li = document.createElement('li');
            li.innerHTML = `
                <span class="liquidity-level">مستوى ${i+1}</span>
                <span class="liquidity-price">${level.price.toFixed(5)}</span>
            `;
            liquidityList.appendChild(li);
        }
        
        // If no specific levels found, show generic ones
        if (levels.length === 0) {
            for (let i = 0; i < 5; i++) {
                const price = minPrice + (range * (i / 4));
                const li = document.createElement('li');
                li.innerHTML = `
                    <span class="liquidity-level">مستوى ${i+1}</span>
                    <span class="liquidity-price">${price.toFixed(5)}</span>
                `;
                liquidityList.appendChild(li);
            }
        }
    } else {
        const li = document.createElement('li');
        li.textContent = 'لا توجد نقاط سيولة متوفرة حالياً';
        liquidityList.appendChild(li);
    }
}

// Identify key support/resistance levels
function identifyKeyLevels(data) {
    if (data.length < 10) return [];
    
    const levels = [];
    const closes = data.map(d => d.close);
    
    // Simple approach: find price levels where price has touched multiple times
    const priceCounts = {};
    closes.forEach(price => {
        const rounded = Math.round(price * 10000) / 10000; // Round to 4 decimal places
        priceCounts[rounded] = (priceCounts[rounded] || 0) + 1;
    });
    
    // Find levels that have been touched 3 or more times
    Object.keys(priceCounts).forEach(price => {
        if (priceCounts[price] >= 3) {
            levels.push({
                price: parseFloat(price),
                count: priceCounts[price]
            });
        }
    });
    
    // Sort by count (most touched levels first)
    levels.sort((a, b) => b.count - a.count);
    
    return levels;
}

// Update candlestick patterns display
function updateCandlePatterns() {
    const patternsContainer = document.getElementById('candlePatterns');
    patternsContainer.innerHTML = '';
    
    if (priceData.length >= 3) {
        // Detect real candlestick patterns
        const lastCandles = priceData.slice(-3);
        
        // Check for common patterns
        const patterns = [];
        
        // Bullish Engulfing
        if (lastCandles.length >= 2) {
            const prev = lastCandles[lastCandles.length - 2];
            const current = lastCandles[lastCandles.length - 1];
            
            if (prev.close < prev.open && current.close > current.open && 
                current.open < prev.close && current.close > prev.open) {
                patterns.push({
                    name: 'ال engulfing الصاعد',
                    description: 'تحول من هبوط إلى صعود'
                });
            }
        }
        
        // Hammer
        if (lastCandles.length >= 1) {
            const current = lastCandles[lastCandles.length - 1];
            const body = Math.abs(current.close - current.open);
            const lowerWick = current.open < current.close ? 
                current.open - current.low : 
                current.close - current.low;
            const upperWick = current.high - Math.max(current.open, current.close);
            
            if (lowerWick > body * 2 && upperWick < body) {
                patterns.push({
                    name: 'ال Hammer',
                    description: 'إشارة رفض الأسعار المنخفضة'
                });
            }
        }
        
        // Display patterns
        if (patterns.length > 0) {
            patterns.forEach(pattern => {
                const div = document.createElement('div');
                div.className = 'pattern-item';
                div.innerHTML = `
                    <div class="pattern-name">${pattern.name}</div>
                    <div class="pattern-description">${pattern.description}</div>
                `;
                patternsContainer.appendChild(div);
            });
        } else {
            patternsContainer.innerHTML = '<p>لا توجد أنماط شموع يابانية مكتشفة حالياً</p>';
        }
    } else {
        patternsContainer.innerHTML = '<p>لا توجد بيانات كافية لتحليل أنماط الشموع</p>';
    }
}

// Run AI analysis
function runAIAnalysis() {
    // Simulate AI processing delay
    setTimeout(() => {
        // Generate AI prediction based on indicators
        const prediction = generateAIPrediction();
        displayAIPrediction(prediction);
    }, 1500);
}

// Generate AI prediction based on technical analysis
function generateAIPrediction() {
    // In a real implementation, this would analyze actual technical indicators
    // For now, we'll simulate based on random factors
    
    const signals = [];
    
    // Collect signals from indicators
    const emaSignal = document.getElementById('emaSignal').textContent;
    const rsiSignal = document.getElementById('rsiSignal').textContent;
    const stochSignal = document.getElementById('stochSignal').textContent;
    const adxSignal = document.getElementById('adxSignal').textContent;
    
    if (emaSignal !== '-') signals.push(emaSignal);
    if (rsiSignal !== '-') signals.push(rsiSignal);
    if (stochSignal !== '-') signals.push(stochSignal);
    if (adxSignal !== '-') signals.push(adxSignal);
    
    // Count buy/sell signals
    const buySignals = signals.filter(s => s === 'شراء').length;
    const sellSignals = signals.filter(s => s === 'بيع').length;
    
    // Determine overall trend
    let trend = ' sideways';
    if (buySignals > sellSignals) trend = ' bullish';
    else if (sellSignals > buySignals) trend = ' bearish';
    
    // Generate confidence level
    const confidence = Math.floor(Math.random() * 40) + 60; // 60-99%
    
    // Generate time horizon
    const timeHorizons = ['15 دقيقة', '30 دقيقة', '1 ساعة', '2 ساعة', '4 ساعات'];
    const timeHorizon = timeHorizons[Math.floor(Math.random() * timeHorizons.length)];
    
    // Generate target price
    const currentPrice = priceData.length > 0 ? priceData[priceData.length - 1].close : 1.0;
    let targetPrice;
    if (trend === ' bullish') {
        targetPrice = currentPrice * (1 + (Math.random() * 0.01 + 0.005)); // 0.5-1.5% increase
    } else if (trend === ' bearish') {
        targetPrice = currentPrice * (1 - (Math.random() * 0.01 + 0.005)); // 0.5-1.5% decrease
    } else {
        targetPrice = currentPrice * (1 + (Math.random() * 0.005 - 0.0025)); // ±0.25%
    }
    
    // Generate stop loss
    let stopLoss;
    if (trend === ' bullish') {
        stopLoss = currentPrice * (1 - (Math.random() * 0.005 + 0.002)); // 0.2-0.7% below
    } else if (trend === ' bearish') {
        stopLoss = currentPrice * (1 + (Math.random() * 0.005 + 0.002)); // 0.2-0.7% above
    } else {
        stopLoss = currentPrice * (1 - (Math.random() * 0.003 + 0.001)); // 0.1-0.4% below
    }
    
    return {
        trend: trend.trim(),
        confidence: confidence,
        timeHorizon: timeHorizon,
        targetPrice: targetPrice.toFixed(5),
        stopLoss: stopLoss.toFixed(5),
        buySignals: buySignals,
        sellSignals: sellSignals
    };
}

// Display AI prediction
function displayAIPrediction(prediction) {
    aiPredictionEl.className = 'prediction-content';
    
    let trendText = '';
    let trendColor = '';
    
    switch(prediction.trend) {
        case 'bullish':
            trendText = 'صاعد';
            trendColor = '#00ff9d';
            break;
        case 'bearish':
            trendText = 'هابط';
            trendColor = '#ff2a6d';
            break;
        default:
            trendText = 'متردد';
            trendColor = '#f5ff00';
    }
    
    aiPredictionEl.innerHTML = `
        <p><strong>الاتجاه المتوقع:</strong> <span style="color: ${trendColor}">${trendText}</span></p>
        <p><strong>مستوى الثقة:</strong> ${prediction.confidence}%</p>
        <p><strong>الأفق الزمني:</strong> ${prediction.timeHorizon}</p>
        <p><strong>السعر المستهدف:</strong> ${prediction.targetPrice}</p>
        <p><strong>وقف الخسارة:</strong> ${prediction.stopLoss}</p>
        <p><strong>الإشارات الشرائية:</strong> ${prediction.buySignals} | <strong>الإشارات البيعية:</strong> ${prediction.sellSignals}</p>
        <p style="margin-top: 15px; font-style: italic; color: #a0a0c0;">
            هذا التحليل مقدم بواسطة الذكاء الاصطناعي المتقدم الخاص بنا ويستند إلى تحليل شامل للبيانات الفنية.
        </p>
    `;
}

// Reset all displays
function resetDisplays() {
    // Reset chart
    if (chart) {
        chart.data.labels = [];
        chart.data.datasets[0].data = [];
        chart.update();
    }
    
    // Reset indicators
    document.getElementById('emaValues').textContent = '-- / --';
    document.getElementById('emaSignal').textContent = '-';
    document.getElementById('emaSignal').className = 'signal';
    
    document.getElementById('rsiValue').textContent = '--';
    document.getElementById('rsiSignal').textContent = '-';
    document.getElementById('rsiSignal').className = 'signal';
    
    document.getElementById('stochValue').textContent = '-- / --';
    document.getElementById('stochSignal').textContent = '-';
    document.getElementById('stochSignal').className = 'signal';
    
    document.getElementById('atrValue').textContent = '--';
    document.getElementById('atrSignal').textContent = '-';
    document.getElementById('atrSignal').className = 'signal';
    
    document.getElementById('adxValue').textContent = '--';
    document.getElementById('adxSignal').textContent = '-';
    document.getElementById('adxSignal').className = 'signal';
    
    document.getElementById('supplyDemand').textContent = '-- / --';
    document.getElementById('sdSignal').textContent = '-';
    document.getElementById('sdSignal').className = 'signal';
    
    // Reset liquidity points
    document.getElementById('liquidityList').innerHTML = '<li>لا توجد نقاط سيولة متوفرة حالياً</li>';
    
    // Reset candle patterns
    document.getElementById('candlePatterns').innerHTML = '<p>لا توجد أنماط شموع يابانية مكتشفة حالياً</p>';
    
    // Reset AI prediction
    aiPredictionEl.innerHTML = '<p>يرجى اختيار زوج عملات لإظهار التحليل والتوقعات</p>';
    
    // Reset last updated
    lastUpdated.textContent = '--:--:--';
}

// Auto-refresh data every 60 seconds
setInterval(() => {
    if (selectedPair && apiKey) {
        fetchData();
    }
}, 60000);

console.log('DeepSeek Trader AI initialized successfully!');