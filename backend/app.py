from flask import Flask, request, jsonify
from flask_cors import CORS
from textblob import TextBlob
import nltk
import logging

# Download required NLTK data
try:
    nltk.data.find('tokenizers/punkt')
except LookupError:
    nltk.download('punkt')

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def analyze_sentiment(text):
    """
    Analyze the sentiment of the given text.
    Returns: (sentiment, confidence_score, polarity)
    """
    if not text or text.strip() == "":
        return "Neutral", 0.5, 0.0
    
    try:
        # Create TextBlob object
        analysis = TextBlob(text)
        polarity = analysis.sentiment.polarity
        subjectivity = analysis.sentiment.subjectivity
        
        # Determine sentiment based on polarity
        if polarity > 0.1:
            sentiment = "Positive"
            confidence = min((polarity + 1) / 2, 0.95)  # Normalize to 0-0.95
        elif polarity < -0.1:
            sentiment = "Negative"
            confidence = min((abs(polarity) + 1) / 2, 0.95)
        else:
            sentiment = "Neutral"
            confidence = 0.7
            
        return sentiment, round(confidence, 3), round(polarity, 3)
    
    except Exception as e:
        logger.error(f"Error analyzing sentiment: {e}")
        return "Error", 0.0, 0.0

@app.route('/')
def home():
    """Home endpoint to check if API is running"""
    return jsonify({
        "message": "Sentiment Analysis API is running!",
        "endpoints": {
            "/predict": "POST - Analyze sentiment of text",
            "/health": "GET - Check API health"
        }
    })

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "service": "sentiment-analysis-api"
    })

@app.route('/predict', methods=['POST'])
def predict():
    """Main endpoint for sentiment analysis"""
    try:
        # Get JSON data from request
        data = request.get_json()
        
        if not data or 'text' not in data:
            return jsonify({
                "error": "Missing 'text' field in request body"
            }), 400
        
        text = data['text']
        
        # Validate input
        if not isinstance(text, str):
            return jsonify({
                "error": "'text' must be a string"
            }), 400
        
        if len(text.strip()) == 0:
            return jsonify({
                "error": "Text cannot be empty"
            }), 400
        
        # Analyze sentiment
        sentiment, confidence, polarity = analyze_sentiment(text)
        
        # Prepare response
        response = {
            "text": text,
            "sentiment": sentiment,
            "confidence": confidence,
            "polarity": polarity,
            "status": "success"
        }
        
        logger.info(f"Analyzed: '{text[:50]}...' -> {sentiment} (conf: {confidence})")
        
        return jsonify(response)
    
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        return jsonify({
            "error": "Internal server error",
            "details": str(e)
        }), 500

@app.route('/batch_predict', methods=['POST'])
def batch_predict():
    """Endpoint for analyzing multiple texts at once"""
    try:
        data = request.get_json()
        
        if not data or 'texts' not in data:
            return jsonify({"error": "Missing 'texts' array in request body"}), 400
        
        texts = data['texts']
        
        if not isinstance(texts, list):
            return jsonify({"error": "'texts' must be an array"}), 400
        
        if len(texts) > 50:  # Limit batch size
            return jsonify({"error": "Batch size limited to 50 texts"}), 400
        
        results = []
        for text in texts:
            if isinstance(text, str):
                sentiment, confidence, polarity = analyze_sentiment(text)
                results.append({
                    "text": text,
                    "sentiment": sentiment,
                    "confidence": confidence,
                    "polarity": polarity
                })
        
        return jsonify({
            "results": results,
            "count": len(results),
            "status": "success"
        })
    
    except Exception as e:
        logger.error(f"Batch prediction error: {e}")
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)