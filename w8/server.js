const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Load API key from config
let OPENAI_API_KEY = '';

function loadAPIKey() {
    try {
        const configPath = path.join(__dirname, 'private', 'config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        OPENAI_API_KEY = config.OPENAI_API_KEY;
        console.log('✅ API Key loaded from config.json');
    } catch (error) {
        console.error('❌ Failed to load API key:', error.message);
    }
}

loadAPIKey();

// Proxy endpoint for image generation
app.post('/api/generate-image', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!OPENAI_API_KEY) {
        return res.status(500).json({ error: 'API key not configured' });
    }

    try {
        console.log('🎨 Generating image with prompt:', prompt);

        const response = await fetch('https://api.openai.com/v1/images/generations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'dall-e-3',
                prompt: prompt,
                n: 1,
                size: '1792x1024',
                quality: 'hd',
                style: 'vivid'
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('❌ OpenAI API error:', data);
            return res.status(response.status).json(data);
        }

        console.log('✅ Image generated successfully');
        res.json(data);
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
    console.log('📡 Image generation endpoint: POST http://localhost:3000/api/generate-image');
});

