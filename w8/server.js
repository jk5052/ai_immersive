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
let UNSPLASH_API_KEY = '';

function loadAPIKey() {
    try {
        const configPath = path.join(__dirname, 'private', 'config.json');
        const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        UNSPLASH_API_KEY = config.UNSPLASH_API_KEY;
        console.log('✅ Unsplash API Key loaded from config.json');
    } catch (error) {
        console.error('❌ Failed to load API key:', error.message);
    }
}

loadAPIKey();

// Proxy endpoint for image search
app.post('/api/generate-image', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    if (!UNSPLASH_API_KEY) {
        return res.status(500).json({ error: 'API key not configured' });
    }

    try {
        console.log('🎨 Searching image with prompt:', prompt);

        const response = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(prompt)}&per_page=1&client_id=${UNSPLASH_API_KEY}`, {
            method: 'GET',
            headers: {
                'Accept-Version': 'v1'
            }
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('❌ Unsplash API error:', data);
            return res.status(response.status).json(data);
        }

        if (!data.results || data.results.length === 0) {
            console.log('⚠️ No images found, using fallback');
            return res.json({
                data: [{ url: 'https://via.placeholder.com/1792x1024?text=No+Image+Found' }]
            });
        }

        console.log('✅ Image found successfully');
        // Return in OpenAI format for compatibility
        res.json({
            data: [{ url: data.results[0].urls.regular }]
        });
    } catch (error) {
        console.error('❌ Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Image proxy endpoint
app.get('/api/proxy-image', async (req, res) => {
    const { url } = req.query;

    if (!url) {
        return res.status(400).json({ error: 'URL is required' });
    }

    try {
        const response = await fetch(url);
        const buffer = await response.buffer();

        res.set('Content-Type', response.headers.get('content-type'));
        res.set('Access-Control-Allow-Origin', '*');
        res.send(buffer);
    } catch (error) {
        console.error('❌ Proxy error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running at http://localhost:${PORT}`);
    console.log('📡 Image generation endpoint: POST http://localhost:3000/api/generate-image');
});

