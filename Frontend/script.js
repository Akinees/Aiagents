class SentimentAnalyzer {
    constructor() {
        this.API_BASE_URL = 'http://localhost:5000';
        this.history = JSON.parse(localStorage.getItem('sentimentHistory')) || [];
        this.maxHistoryItems = 10;
        
        this.initElements();
        this.bindEvents();
        this.updateCharCount();
        this.renderHistory();
        this.checkAPIHealth();
    }
    
    initElements() {
        // Input elements
        this.textInput = document.getElementById('textInput');
        this.analyzeBtn = document.getElementById('analyzeBtn');
        this.clearBtn = document.getElementById('clearBtn');
        this.exampleBtn = document.getElementById('exampleBtn');
        this.charCount = document.getElementById('charCount');
        this.wordCount = document.getElementById('wordCount');
        
        // Result elements
        this.loading = document.getElementById('loading');
        this.result = document.getElementById('result');
        this.error = document.getElementById('error');
        
        // Sentiment display
        this.sentimentText = document.getElementById('sentimentText');
        this.sentimentIcon = document.getElementById('sentimentIcon');
        this.sentimentBadge = document.getElementById('sentimentBadge');
        this.confidenceValue = document.getElementById('confidenceValue');
        this.confidenceBar = document.getElementById('confidenceBar');
        
        // Details
        this.analyzedText = document.getElementById('analyzedText');
        this.polarityValue = document.getElementById('polarityValue');
        this.polarityIndicator = document.getElementById('polarityIndicator');
        this.historyList = document.getElementById('historyList');
        
        // Error elements
        this.errorTitle = document.getElementById('errorTitle');
        this.errorMessage = document.getElementById('errorMessage');
        this.retryBtn = document.getElementById('retryBtn');
    }
    
    bindEvents() {
        // Text input events
        this.textInput.addEventListener('input', () => this.updateCharCount());
        
        // Button events
        this.analyzeBtn.addEventListener('click', () => this.analyzeSentiment());
        this.clearBtn.addEventListener('click', () => this.clearInput());
        this.exampleBtn.addEventListener('click', () => this.loadExample());
        this.retryBtn.addEventListener('click', () => this.retryAnalysis());
        
        // Enter key support
        this.textInput.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.analyzeSentiment();
            }
        });
    }
    
    updateCharCount() {
        const text = this.textInput.value;
        const charCount = text.length;
        const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
        
        this.charCount.textContent = `Characters: ${charCount}`;
        this.wordCount.textContent = `Words: ${wordCount}`;
        
        // Update button state
        this.analyzeBtn.disabled = charCount === 0;
    }
    
    async checkAPIHealth() {
        try {
            const response = await fetch(`${this.API_BASE_URL}/health`);
            if (response.ok) {
                console.log('✅ API is healthy and ready');
            } else {
                this.showError('API Warning', 'Backend API may not be fully operational');
            }
        } catch (error) {
            console.warn('⚠️ API health check failed:', error.message);
        }
    }
    
    async analyzeSentiment() {
        const text = this.textInput.value.trim();
        
        if (!text) {
            this.showError('Input Required', 'Please enter some text to analyze.');
            return;
        }
        
        // Show loading state
        this.showLoading();
        
        try {
            const response = await fetch(`${this.API_BASE_URL}/predict`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ text: text })
            });
            
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'API request failed');
            }
            
            // Display results
            this.displayResults(data);
            
            // Add to history
            this.addToHistory(text, data);
            
        } catch (error) {
            console.error('Analysis error:', error);
            this.showError(
                'Analysis Failed', 
                error.message || 'Could not connect to the sentiment analysis service. Please make sure the backend server is running.'
            );
        }
    }
    
    displayResults(data) {
        // Hide loading and error, show results
        this.hideLoading();
        this.hideError();
        this.result.classList.remove('hidden');
        
        // Update sentiment display
        this.sentimentText.textContent = data.sentiment;
        this.updateSentimentBadge(data.sentiment);
        
        // Update confidence
        const confidencePercent = Math.round(data.confidence * 100);
        this.confidenceValue.textContent = `${confidencePercent}%`;
        this.confidenceBar.style.width = `${confidencePercent}%`;
        
        // Update analyzed text (truncate if too long)
        const displayText = data.text.length > 150 ? 
            data.text.substring(0, 150) + '...' : data.text;
        this.analyzedText.textContent = displayText;
        
        // Update polarity
        this.polarityValue.textContent = data.polarity.toFixed(2);
        
        // Position polarity indicator (-1 to 1 range maps to 0% to 100%)
        const polarityPosition = ((data.polarity + 1) / 2) * 100;
        this.polarityIndicator.style.left = `${polarityPosition}%`;
        
        // Add emoji based on sentiment
        let emoji = '😐';
        if (data.sentiment === 'Positive') emoji = '😊';
        if (data.sentiment === 'Negative') emoji = '😞';
        
        // Show notification
        this.showNotification(`Sentiment: ${data.sentiment} ${emoji} (${confidencePercent}% confidence)`);
    }
    
    updateSentimentBadge(sentiment) {
        // Remove all sentiment classes
        this.sentimentBadge.classList.remove('positive', 'negative', 'neutral');
        
        // Add current sentiment class
        this.sentimentBadge.classList.add(sentiment.toLowerCase());
        
        // Update icon
        let iconClass = 'fas fa-meh';
        if (sentiment === 'Positive') iconClass = 'fas fa-smile';
        if (sentiment === 'Negative') iconClass = 'fas fa-frown';
        
        this.sentimentIcon.className = iconClass;
    }
    
    addToHistory(text, data) {
        const historyItem = {
            text: text,
            sentiment: data.sentiment,
            confidence: data.confidence,
            polarity: data.polarity,
            timestamp: new Date().toISOString()
        };
        
        // Add to beginning of array
        this.history.unshift(historyItem);
        
        // Keep only last N items
        if (this.history.length > this.maxHistoryItems) {
            this.history = this.history.slice(0, this.maxHistoryItems);
        }
        
        // Save to localStorage
        localStorage.setItem('sentimentHistory', JSON.stringify(this.history));
        
        // Update display
        this.renderHistory();
    }
    
    renderHistory() {
        if (this.history.length === 0) {
            this.historyList.innerHTML = '<p class="empty-history">No analysis history yet</p>';
            return;
        }
        
        this.historyList.innerHTML = this.history.map((item, index) => `
            <div class="history-item">
                <div class="history-text">${this.truncateText(item.text, 80)}</div>
                <div class="history-sentiment">
                    <span class="sentiment-${item.sentiment.toLowerCase()}">
                        ${item.sentiment}
                    </span>
                    <span>${Math.round(item.confidence * 100)}%</span>
                </div>
            </div>
        `).join('');
    }
    
    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }
    
    clearInput() {
        this.textInput.value = '';
        this.updateCharCount();
        this.result.classList.add('hidden');
        this.error.classList.add('hidden');
        this.showNotification('Text cleared');
    }
    
    loadExample() {
        const examples = [
            "I absolutely love this product! It has exceeded all my expectations and made my life so much better.",
            "The customer service was terrible. I waited for hours and no one helped me. Very disappointed.",
            "The weather today is mild with temperatures around 20 degrees Celsius. It might rain in the afternoon.",
            "This movie was okay, nothing special but not bad either. The acting was decent but the plot was predictable.",
            "I'm extremely frustrated with this situation. Everything that could go wrong has gone wrong today!",
            "What an amazing experience! The team did a phenomenal job and I couldn't be happier with the results.",
            "The meeting is scheduled for 2 PM tomorrow in the main conference room. Please bring your reports.",
            "I feel indifferent about the new policy changes. They don't really affect me one way or another."
        ];
        
        const randomExample = examples[Math.floor(Math.random() * examples.length)];
        this.textInput.value = randomExample;
        this.updateCharCount();
        this.showNotification('Example text loaded');
    }
    
    retryAnalysis() {
        this.hideError();
        this.analyzeSentiment();
    }
    
    showLoading() {
        this.loading.classList.remove('hidden');
        this.result.classList.add('hidden');
        this.error.classList.add('hidden');
        this.analyzeBtn.disabled = true;
        this.analyzeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Analyzing...';
    }
    
    hideLoading() {
        this.loading.classList.add('hidden');
        this.analyzeBtn.disabled = false;
        this.analyzeBtn.innerHTML = '<i class="fas fa-chart-bar"></i> Analyze Sentiment';
    }
    
    showError(title, message) {
        this.hideLoading();
        this.result.classList.add('hidden');
        
        this.errorTitle.textContent = title;
        this.errorMessage.textContent = message;
        this.error.classList.remove('hidden');
    }
    
    hideError() {
        this.error.classList.add('hidden');
    }
    
    showNotification(message) {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.innerHTML = `
            <i class="fas fa-info-circle"></i>
            <span>${message}</span>
        `;
        
        // Style the notification
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #6a11cb 0%, #2575fc 100%);
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            display: flex;
            align-items: center;
            gap: 10px;
            z-index: 1000;
            animation: slideIn 0.3s ease;
            max-width: 400px;
        `;
        
        // Add keyframes for animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
        
        // Add to document
        document.body.appendChild(notification);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const analyzer = new SentimentAnalyzer();
    
    // Make analyzer available globally for debugging
    window.sentimentAnalyzer = analyzer;
    
    // Check if backend is accessible
    console.log('🤖 AI Sentiment Analyzer Demo Initialized');
    console.log('🔗 Backend URL:', analyzer.API_BASE_URL);
    console.log('💾 History items:', analyzer.history.length);
});