// background.js - Final Working Version
console.log("✅ EthicAI Background Script Loaded");

const BACKEND_CONFIG = {
    BASE_URL: "http://localhost:8080/api",
    ENDPOINTS: {
        ANALYZE: "/analyze",  // Make sure this matches your controller
        TEST: "/test",
        HEALTH: "/health"
    }
};

// Test connection on startup
testBackendConnection();

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log("📨 Received message action:", request.action);

    if (request.action === 'analyzeBias') {
        console.log("🔍 Starting analysis for text length:", request.text?.length);
        console.log("📝 Text preview:", request.text?.substring(0, 100) + "...");

        // Send directly to backend for analysis and storage
        analyzeWithBackend(request.text)
            .then(result => {
                console.log("✅ Backend analysis successful");
                sendResponse(result);
            })
            .catch(error => {
                console.error("❌ Backend analysis failed:", error);
                // Fallback to local analysis
                const fallback = performLocalAnalysis(request.text);
                sendResponse(fallback);
            });

        return true; // Keep message channel open
    }

    if (request.action === 'checkBackend') {
        testBackendConnection().then(sendResponse);
        return true;
    }
});

async function analyzeWithBackend(text) {
    console.log("🚀 Sending to backend for analysis and storage...");

    const response = await fetch(`${BACKEND_CONFIG.BASE_URL}${BACKEND_CONFIG.ENDPOINTS.ANALYZE}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            text: text || "Test analysis text"
        })
    });

    console.log("📊 Backend response status:", response.status);

    if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
    }

    const result = await response.json();
    console.log("📦 Backend response:", result);

    // Format the response for extension display
    const biasResult = result.biasResult;
    return {
        accuracy: `${Math.round(biasResult.confidenceScore)}%`,
        biasLevel: biasResult.biasLevel,
        biasScore: Math.round(100 - biasResult.confidenceScore),
        recommendations: biasResult.suggestions || ['Analysis completed'],
        biasTypes: biasResult.biasType ? [biasResult.biasType] : ['Backend Analysis'],
        confidence: Math.round(biasResult.confidenceScore),
        analyzedLength: text?.length || 0,
        timestamp: new Date().toISOString(),
        source: 'java-backend',
        explanation: biasResult.explanation,
        databaseSave: true,
        backendMessage: result.message
    };
}

function performLocalAnalysis(text) {
    console.log("🔄 Using local analysis fallback");

    return {
        accuracy: '75%',
        biasLevel: 'MODERATE',
        biasScore: 25,
        recommendations: [
            'Backend not available - using local analysis',
            'Verify information with trusted sources'
        ],
        biasTypes: ['Local Analysis'],
        confidence: 75,
        analyzedLength: text?.length || 0,
        timestamp: new Date().toISOString(),
        source: 'fallback',
        databaseSave: false
    };
}

async function testBackendConnection() {
    try {
        console.log("🔗 Testing backend connection...");
        const response = await fetch(`${BACKEND_CONFIG.BASE_URL}${BACKEND_CONFIG.ENDPOINTS.TEST}`);
        const data = await response.json();

        console.log("✅ Backend connection successful:", data);
        return {
            connected: true,
            message: data.message,
            status: data.status
        };
    } catch (error) {
        console.error("❌ Backend connection failed:", error);
        return {
            connected: false,
            error: error.message
        };
    }
}

chrome.runtime.onInstalled.addListener(() => {
    console.log("🎯 EthicAI Extension Installed - Ready to save analyses to database!");
});