import { GoogleGenerativeAI } from '@google/generative-ai';

// Hardcoding key for this temporary script to avoid dotenv issues in this context
const genAI = new GoogleGenerativeAI('AIzaSyD1Godx9YnDdX3V2zIkwX_tEeTkdlAuky0');

async function listModels() {
    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
        // There isn't a direct "listModels" on the client SDK usually exposed simply, 
        // but we can try a direct fetch if the SDK doesn't support it easily in this version.
        // Wait, the error message said "Call ListModels to see the list".
        // The node SDK usually has a ModelManager or similar.
        // Let's try to just use a fetch implementation to be dependency-free regarding the SDK version quirks.

        console.log("Fetching models via HTTP REST API...");
        const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models?key=AIzaSyD1Godx9YnDdX3V2zIkwX_tEeTkdlAuky0');
        const data = await response.json();

        if (data.models) {
            console.log("AVAILABLE MODELS:");
            data.models.forEach(m => {
                if (m.supportedGenerationMethods && m.supportedGenerationMethods.includes('generateContent')) {
                    console.log(`- ${m.name}`);
                }
            });
        } else {
            console.log("No models found or error:", data);
        }

    } catch (error) {
        console.error('Error listing models:', error);
    }
}

listModels();
