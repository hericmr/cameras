const IMAGE_BASE = 'https://egov.santos.sp.gov.br/santosmapeada/Gestao/Cameras/MapaCamera/imagemCamera/';
const CAMERA_PROXY_URL = process.env.REACT_APP_CAMERA_PROXY_URL ||
    (process.env.PUBLIC_URL === '/cameras' ? '' : '/.netlify/functions/camera');

export function cameraFrameUrl(url) {
    const frameUrl = new URL(url);
    if (frameUrl.href.startsWith(IMAGE_BASE)) {
        if (CAMERA_PROXY_URL) {
            const proxyUrl = new URL(CAMERA_PROXY_URL, window.location.origin);
            proxyUrl.searchParams.set('id', frameUrl.pathname.split('/').filter(Boolean).slice(-1)[0]);
            proxyUrl.searchParams.set('t', Date.now());
            return proxyUrl.href;
        }
        frameUrl.pathname = frameUrl.pathname.replace(/(\/imagemCamera\/\d+)(?:\/\d+)?\/?$/, `$1/${Date.now()}`);
    } else {
        frameUrl.searchParams.set('t', Date.now());
    }
    return frameUrl.href;
}
