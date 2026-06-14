const fetch = require('node-fetch');

module.exports = async (req, res) => {
    // Enable CORS headers so your web player can read the stream
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // 1. Extract the target URL from the query parameter
    const targetUrl = req.query.url;
    if (!targetUrl) {
        return res.status(400).send('Missing "url" parameter.');
    }

    try {
        // 2. Parse out custom headers from the incoming URL parameters if present
        // Default to standard browser behavior if not explicitly provided
        const customHeaders = req.query.headers ? JSON.parse(decodeURIComponent(req.query.headers)) : {};

        const fetchOptions = {
            method: 'GET',
            headers: {
                // Emulate a standard desktop browser to pass basic anti-bot checks
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': '*/*',
                'Accept-Language': 'en-US,en;q=0.9',
                'Referer': customHeaders.referer || 'https://megacloud.live/',
                'Origin': customHeaders.origin || 'https://megacloud.live',
                ...customHeaders
            }
        };

        // 3. Execute the request to the upstream streaming server
        const upstreamResponse = require('https').get(targetUrl, fetchOptions, (upstreamRes) => {
            // Forward the content type (e.g., application/x-mpegURL or video/MP2T)
            res.setHeader('Content-Type', upstreamRes.headers['content-type'] || 'application/x-mpegURL');
            
            // Pipe the data directly to the response stream to minimize memory usage
            upstreamRes.pipe(res);
        });

        upstreamResponse.on('error', (err) => {
            console.error('Upstream error:', err);
            res.status(500).send('Error fetching upstream resource.');
        });

    } catch (error) {
        console.error('Proxy Error:', error);
        res.status(500).send('Internal Server Proxy Error');
    }
};
