
async function testPollinations() {
    try {
        console.log("Testing Pollinations.ai Text API...");
        const response = await fetch('https://text.pollinations.ai/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                messages: [
                    { role: 'system', content: 'You are a helpful assistant.' },
                    { role: 'user', content: 'Reply with JSON: {"status": "ok"}' }
                ],
                model: 'openai'
            })
        });

        const text = await response.text();
        console.log("Response:", text);
    } catch (e) {
        console.error("Error:", e);
    }
}

testPollinations();
