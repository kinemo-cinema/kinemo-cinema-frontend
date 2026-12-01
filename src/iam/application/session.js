const storageKey = 'kinemo-session';

export function clearSession() {
    sessionStorage.removeItem(storageKey);
    localStorage.removeItem('kinemo-authenticated');
}

export function saveSession(account) {
    sessionStorage.setItem(storageKey, JSON.stringify({
        id: account.id,
        username: account.username,
        role: account.role,
        token: account.token,
        expiresAt: account.expiresAt
    }));
}

export function getSession() {
    try {
        const account = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
        if (!account?.token || !account.username || !['Manager', 'Technician'].includes(account.role) || !Number.isFinite(Date.parse(account.expiresAt)) ||
            Date.parse(account.expiresAt) <= Date.now()) {
            clearSession();
            return null;
        }
        return account;
    } catch {
        clearSession();
        return null;
    }
}

export function isManager() {
    return getSession()?.role === 'Manager';
}

export function canAccessPage(path) {
    if (path === '/account/password') return true;
    if (!isManager() && path === '/room-readiness/rooms/new') return false;
    return isManager() || /^\/(dashboard|room-readiness|seat-allocation|execution|maintenance|profile\/technician)(\/|$)/.test(path);
}
