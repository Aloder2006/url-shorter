const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Simple in-memory database (use a real database in production)
const urlDatabase = new Map();
const urlStats = new Map();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Function to generate random short code
function generateShortCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Function to validate URL
function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

// Home page
app.get('/', (req, res) => {
    res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>URL Shortener</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: #000;
                min-height: 100vh;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                margin: 0;
            }
            
            .container {
                background: #111;
                border-radius: 16px;
                padding: 48px;
                box-shadow: 0 8px 32px rgba(255,255,255,0.1);
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255,255,255,0.1);
                max-width: 480px;
                width: 100%;
                text-align: center;
            }
            
            .title {
                color: #fff;
                margin-bottom: 16px;
                font-size: 2.4em;
                font-weight: 700;
                letter-spacing: -0.02em;
            }
            
            .subtitle {
                color: #888;
                margin-bottom: 48px;
                font-size: 1em;
                font-weight: 400;
            }
            
            .input-group {
                margin-bottom: 24px;
                position: relative;
            }
            
            input[type="url"] {
                width: 100%;
                padding: 16px 24px;
                border: 2px solid #333;
                border-radius: 12px;
                font-size: 16px;
                outline: none;
                transition: all 0.3s ease;
                background: #222;
                color: #fff;
            }
            
            input[type="url"]::placeholder {
                color: #666;
            }
            
            input[type="url"]:focus {
                border-color: #fff;
                background: #1a1a1a;
            }
            
            .btn {
                background: #fff;
                color: #000;
                border: none;
                padding: 16px 32px;
                border-radius: 12px;
                font-size: 16px;
                font-weight: 600;
                cursor: pointer;
                transition: all 0.3s ease;
                width: 100%;
                margin-top: 16px;
            }
            
            .btn:hover {
                background: #f0f0f0;
                transform: translateY(-2px);
            }
            
            .btn:active {
                transform: translateY(0);
            }
            
            .result {
                margin-top: 32px;
                padding: 24px;
                background: #1a1a1a;
                border-radius: 12px;
                border: 1px solid #333;
                display: none;
            }
            
            .result h3 {
                color: #fff;
                margin-bottom: 16px;
                font-size: 1.1em;
                font-weight: 600;
            }
            
            .short-url {
                background: #222;
                padding: 16px 20px;
                border-radius: 8px;
                margin: 16px 0;
                word-break: break-all;
                font-family: 'Courier New', monospace;
                font-size: 15px;
                color: #fff;
                border: 1px solid #333;
            }
            
            .copy-btn {
                background: #fff;
                color: #000;
                padding: 12px 24px;
                border-radius: 8px;
                font-size: 14px;
                margin-top: 16px;
                width: auto;
                min-width: 120px;
            }
            
            .copy-btn:hover {
                background: #f0f0f0;
            }
            
            .error {
                color: #ff6b6b;
                background: rgba(255, 107, 107, 0.1);
                padding: 16px;
                border-radius: 8px;
                margin-top: 16px;
                display: none;
                border: 1px solid rgba(255, 107, 107, 0.3);
            }
            
            @media (max-width: 600px) {
                .container {
                    padding: 32px 24px;
                    margin: 16px;
                }
                
                .title {
                    font-size: 2em;
                }
                
                input[type="url"] {
                    padding: 14px 20px;
                }
                
                .btn {
                    padding: 14px 28px;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <h1 class="title">🔗 URL Shortener</h1>
            <p class="subtitle">Shorten your long URLs quickly and easily</p>
            
            <form id="urlForm">
                <div class="input-group">
                    <input type="url" id="originalUrl" placeholder="Enter the URL you want to shorten..." required>
                </div>
                <button type="submit" class="btn">Shorten URL</button>
            </form>
            
            <div class="error" id="error"></div>
            
            <div class="result" id="result">
                <h3>Your shortened URL:</h3>
                <div class="short-url" id="shortUrl"></div>
                <button class="btn copy-btn" onclick="copyToClipboard()">Copy Link</button>
            </div>
        </div>

        <script>
            let generatedShortUrl = '';
            
            document.getElementById('urlForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                
                const originalUrl = document.getElementById('originalUrl').value;
                const errorDiv = document.getElementById('error');
                const resultDiv = document.getElementById('result');
                
                // Hide previous errors and results
                errorDiv.style.display = 'none';
                resultDiv.style.display = 'none';
                
                try {
                    const response = await fetch('/shorten', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ originalUrl })
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        generatedShortUrl = data.shortUrl;
                        document.getElementById('shortUrl').textContent = data.shortUrl;
                        resultDiv.style.display = 'block';
                    } else {
                        throw new Error(data.error);
                    }
                } catch (error) {
                    errorDiv.textContent = error.message;
                    errorDiv.style.display = 'block';
                }
            });
            
            function copyToClipboard() {
                navigator.clipboard.writeText(generatedShortUrl).then(() => {
                    const copyBtn = document.querySelector('.copy-btn');
                    const originalText = copyBtn.textContent;
                    copyBtn.textContent = 'Copied ✓';
                    copyBtn.style.background = '#4ade80';
                    copyBtn.style.color = '#000';
                    
                    setTimeout(() => {
                        copyBtn.textContent = originalText;
                        copyBtn.style.background = '#fff';
                        copyBtn.style.color = '#000';
                    }, 2000);
                });
            }
        </script>
    </body>
    </html>
    `);
});

// API to shorten URL
app.post('/shorten', (req, res) => {
    const { originalUrl } = req.body;
    
    // Check if URL exists
    if (!originalUrl) {
        return res.status(400).json({ error: 'Please enter a valid URL' });
    }
    
    // Validate URL
    if (!isValidUrl(originalUrl)) {
        return res.status(400).json({ error: 'Invalid URL. Make sure it starts with http:// or https://' });
    }
    
    // Search for existing URL
    for (const [shortCode, data] of urlDatabase.entries()) {
        if (data.originalUrl === originalUrl) {
            const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
            return res.json({ shortUrl, shortCode });
        }
    }
    
    // Generate new code
    let shortCode;
    do {
        shortCode = generateShortCode();
    } while (urlDatabase.has(shortCode));
    
    // Save data
    urlDatabase.set(shortCode, {
        originalUrl,
        createdAt: new Date(),
        clicks: 0
    });
    
    urlStats.set(shortCode, { clicks: 0 });
    
    const shortUrl = `${req.protocol}://${req.get('host')}/${shortCode}`;
    res.json({ shortUrl, shortCode });
});

// API to get specific URL stats
app.get('/stats/:shortCode', (req, res) => {
    const { shortCode } = req.params;
    const urlData = urlDatabase.get(shortCode);
    
    if (!urlData) {
        return res.status(404).json({ error: 'URL not found' });
    }
    
    res.json({
        originalUrl: urlData.originalUrl,
        clicks: urlData.clicks,
        createdAt: urlData.createdAt
    });
});

// Redirect to original URL
app.get('/:shortCode', (req, res) => {
    const { shortCode } = req.params;
    const urlData = urlDatabase.get(shortCode);
    
    if (!urlData) {
        return res.status(404).send(`
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <title>URL Not Found</title>
                <style>
                    body {
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        text-align: center;
                        padding: 50px;
                        background: #000;
                        color: #fff;
                        margin: 0;
                    }
                    .container {
                        background: #111;
                        color: #fff;
                        padding: 48px;
                        border-radius: 16px;
                        display: inline-block;
                        border: 1px solid #333;
                    }
                    h1 { 
                        color: #ff6b6b;
                        margin-bottom: 16px;
                    }
                    p {
                        color: #888;
                        margin-bottom: 24px;
                    }
                    a {
                        color: #fff;
                        text-decoration: none;
                        font-weight: 600;
                        padding: 12px 24px;
                        background: #333;
                        border-radius: 8px;
                        transition: background 0.3s ease;
                    }
                    a:hover {
                        background: #444;
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <h1>404 - URL Not Found</h1>
                    <p>Sorry, the shortened URL you're looking for doesn't exist.</p>
                    <a href="/">Go Home</a>
                </div>
            </body>
            </html>
        `);
    }
    
    // Increment click count
    urlData.clicks++;
    urlStats.set(shortCode, { clicks: urlData.clicks });
    
    // Redirect
    res.redirect(urlData.originalUrl);
});

// General error handler
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Server error occurred' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>Page Not Found</title>
            <style>
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    text-align: center;
                    padding: 50px;
                    background: #000;
                    color: #fff;
                    margin: 0;
                }
                .container {
                    background: #111;
                    color: #fff;
                    padding: 48px;
                    border-radius: 16px;
                    display: inline-block;
                    border: 1px solid #333;
                }
                h1 { 
                    color: #ff6b6b;
                    margin-bottom: 16px;
                }
                p {
                    color: #888;
                    margin-bottom: 24px;
                }
                a {
                    color: #fff;
                    text-decoration: none;
                    font-weight: 600;
                    padding: 12px 24px;
                    background: #333;
                    border-radius: 8px;
                    transition: background 0.3s ease;
                }
                a:hover {
                    background: #444;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>404 - Page Not Found</h1>
                <p>Sorry, the page you're looking for doesn't exist.</p>
                <a href="/">Go Home</a>
            </div>
        </body>
        </html>
    `);
});

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 Open browser at: http://localhost:${PORT}`);
});

module.exports = app;