#!/usr/bin/env python3
import sys
import os

# Add the current directory to the Python path
sys.path.insert(0, os.path.dirname(os.path.abspath(file)))

from app import app

if name == 'main':
    print("🚀 Starting Sentiment Analysis API Server...")
    print("📡 API will be available at: http://localhost:5000")
    print("🔍 Test the API with: curl -X POST http://localhost:5000/predict -H 'Content-Type: application/json' -d '{\"text\":\"I love this!\"}'")
    print("📝 Press Ctrl+C to stop the server\n")
    
    app.run(debug=True, host='0.0.0.0', port=5000)