const adk = require('@google/adk');

async function test() {
    try {
        const { veerapayAgent } = require('./services/veerapayAgent');
        console.log('Testing InMemoryRunner with iteration...');
        const runner = new adk.InMemoryRunner(veerapayAgent);

        const generator = runner.runAsync({
            userMessage: 'Hello',
            context: { userId: 'test_user' }
        });

        let lastResult = null;
        for await (const chunk of generator) {
            console.log('Chunk keys:', Object.keys(chunk));
            if (chunk.output) {
                console.log('Chunk output:', chunk.output.substring(0, 50) + '...');
            }
            lastResult = chunk;
        }

        console.log('Final Result keys:', Object.keys(lastResult || {}));
        if (lastResult && lastResult.output) {
            console.log('Final Output:', lastResult.output);
        }
    } catch (e) {
        console.log('Error:', e.message);
        console.log(e.stack);
    }
}

test();
