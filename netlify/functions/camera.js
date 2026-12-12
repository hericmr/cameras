const MAP_URL = 'https://egov.santos.sp.gov.br/santosmapeada/Gestao/Cameras/MapaCamera/';
const ALLOWED_ORIGINS = new Set([
    'https://hericmr.github.io',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
]);

let sessionCookie = '';
let sessionExpiresAt = 0;
let sessionRequest;
const frameCache = new Map();

async function getSessionCookie() {
    if (sessionCookie && Date.now() < sessionExpiresAt) return sessionCookie;
    if (!sessionRequest) {
        sessionRequest = fetch(MAP_URL).then((response) => {
            if (!response.ok) throw new Error(`Map request failed: ${response.status}`);
            const cookies = response.headers.getSetCookie()
                .map((cookie) => cookie.split(';', 1)[0])
                .filter(Boolean);
            if (cookies.length === 0) throw new Error('Map response did not set a session cookie');
            sessionCookie = cookies.join('; ');
            sessionExpiresAt = Date.now() + 10 * 60 * 1000;
            return sessionCookie;
        }).finally(() => {
            sessionRequest = undefined;
        });
    }
    return sessionRequest;
}

function response(statusCode, body, headers = {}, isBase64Encoded = false) {
    return { statusCode, body, headers, isBase64Encoded };
}

exports.handler = async (event) => {
    const origin = event.headers?.origin || event.headers?.Origin || '';
    const corsHeaders = ALLOWED_ORIGINS.has(origin) ? {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Vary': 'Origin',
    } : {};

    if (event.httpMethod === 'OPTIONS') return response(204, '', corsHeaders);
    if (event.httpMethod !== 'GET') return response(405, 'Method not allowed', corsHeaders);

    const cameraId = event.queryStringParameters?.id;
    if (!/^\d{1,10}$/.test(cameraId || '')) return response(400, 'Invalid camera id', corsHeaders);

    const cached = frameCache.get(cameraId);
    if (cached && Date.now() - cached.timestamp < 2000) {
        return response(200, cached.body, {
            ...corsHeaders,
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'public, max-age=2',
        }, true);
    }

    try {
        const cookie = await getSessionCookie();
        const imageUrl = `${MAP_URL}imagemCamera/${cameraId}/${Date.now()}`;
        const image = await fetch(imageUrl, {
            headers: {
                'Referer': MAP_URL,
                'Cookie': cookie,
                'Accept': 'image/avif,image/webp,image/*,*/*;q=0.8',
            },
            redirect: 'manual',
        });

        if (!image.ok || !image.headers.get('content-type')?.startsWith('image/jpeg')) {
            sessionCookie = '';
            sessionExpiresAt = 0;
            return response(502, 'Camera image unavailable', {
                ...corsHeaders,
                'Cache-Control': 'no-store',
            });
        }

        const bytes = Buffer.from(await image.arrayBuffer());
        const body = bytes.toString('base64');
        frameCache.set(cameraId, { body, timestamp: Date.now() });
        return response(200, body, {
            ...corsHeaders,
            'Content-Type': 'image/jpeg',
            'Cache-Control': 'public, max-age=2',
            'X-Content-Type-Options': 'nosniff',
        }, true);
    } catch (error) {
        console.error('Camera image proxy failed:', error.message);
        return response(502, 'Camera image unavailable', {
            ...corsHeaders,
            'Cache-Control': 'no-store',
        });
    }
};
