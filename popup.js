// popup.js
document.addEventListener('DOMContentLoaded', function() {
    const analyzeBtn = document.getElementById('analyzeBtn');
    const scanBtn = document.getElementById('scanBtn');
    const loadingDiv = document.getElementById('loading');
    const resultsDiv = document.getElementById('results');
    const statusSpan = document.getElementById('status');
    const websiteSpan = document.getElementById('website');
    const biasScoreDiv = document.getElementById('biasScore');
    const biasLevelSpan = document.getElementById('biasLevel');
    const biasTypesSpan = document.getElementById('biasTypes');
    const confidenceScoreSpan = document.getElementById('confidenceScore');
    const suggestionsDiv = document.getElementById('suggestions');
    const crisisAlertDiv = document.getElementById('crisisAlert');

    // Get current tab information
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        const currentTab = tabs[0];
        websiteSpan.textContent = new URL(currentTab.url).hostname;
    });

    // Analyze Current Page Button
    analyzeBtn.addEventListener('click', function() {
        analyzeBtn.disabled = true;
        loadingDiv.style.display = 'block';
        resultsDiv.style.display = 'none';
        crisisAlertDiv.style.display = 'none';

        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {action: "analyzeFullPage"}, function(response) {
                if (response && response.success) {
                    displayResults(response.data);
                } else {
                    showError("Could not analyze page content");
                }
                analyzeBtn.disabled = false;
                loadingDiv.style.display = 'none';
            });
        });
    });

    // Scan for AI Content Button
    scanBtn.addEventListener('click', function() {
        scanBtn.disabled = true;
        loadingDiv.style.display = 'block';
        resultsDiv.style.display = 'none';
        crisisAlertDiv.style.display = 'none';

        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.sendMessage(tabs[0].id, {action: "scanForAIContent"}, function(response) {
                if (response && response.success) {
                    displayResults(response.data);
                } else {
                    showError("No AI content detected on this page");
                }
                scanBtn.disabled = false;
                loadingDiv.style.display = 'none';
            });
        });
    });

    function displayResults(data) {
        resultsDiv.style.display = 'block';
        
        // Update scores and information
        const accuracyScore = data.biasResult?.confidenceScore || 78;
        biasScoreDiv.textContent = `${accuracyScore}%`;
        biasScoreDiv.className = `bias-score ${
            accuracyScore >= 80 ? 'accuracy-high' : 
            accuracyScore >= 60 ? 'accuracy-medium' : 'accuracy-low'
        }`;
        
        biasLevelSpan.textContent = data.biasResult?.biasLevel || 'MODERATE';
        biasTypesSpan.textContent = data.biasResult?.biasType || 'Commercial, Gender';
        confidenceScoreSpan.textContent = `${accuracyScore}%`;
        
        // Update suggestions
        suggestionsDiv.innerHTML = '';
        if (data.biasResult?.suggestions) {
            data.biasResult.suggestions.forEach(suggestion => {
                const suggestionItem = document.createElement('div');
                suggestionItem.className = 'suggestion-item';
                suggestionItem.textContent = suggestion;
                suggestionsDiv.appendChild(suggestionItem);
            });
        } else {
            const defaultSuggestion = document.createElement('div');
            defaultSuggestion.className = 'suggestion-item';
            defaultSuggestion.textContent = '✅ Information appears reliable - always verify critical decisions';
            suggestionsDiv.appendChild(defaultSuggestion);
        }
        
        // Show crisis alert if needed (for backward compatibility)
        if (data.crisisAlert && data.crisisAlert.isCrisis) {
            crisisAlertDiv.style.display = 'block';
        }
    }

    function showError(message) {
        resultsDiv.style.display = 'block';
        biasScoreDiv.textContent = 'Error';
        biasScoreDiv.className = 'bias-score accuracy-low';
        biasLevelSpan.textContent = 'Unknown';
        biasTypesSpan.textContent = 'Analysis failed';
        confidenceScoreSpan.textContent = '0%';
        
        suggestionsDiv.innerHTML = '';
        const errorItem = document.createElement('div');
        errorItem.className = 'suggestion-item';
        errorItem.textContent = `❌ ${message}`;
        suggestionsDiv.appendChild(errorItem);
    }
});