
async function testPollinationsGet() {
    try {
        console.log("Testing Pollinations.ai Text API (GET)...");
        // Encode the prompt
        const prompt = encodeURIComponent('Say hello');
        const response = await fetch(`https://text.pollinations.ai/${prompt}`);

        const text = await response.text();
        console.log("Response:", text);
    } catch (e) {
        console.error("Error:", e);
    }
}

testPollinationsGet();
