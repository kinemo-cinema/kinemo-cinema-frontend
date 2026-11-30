export function recoverPageVersion(event, storage = sessionStorage, reload = () => window.location.reload(), now = Date.now()) {
    const key = 'kinemo-version-reload';
    const lastReload = Number(storage.getItem(key)) || 0;
    if (now - lastReload < 60000) return;
    storage.setItem(key, String(now));
    event.preventDefault();
    reload();
}
