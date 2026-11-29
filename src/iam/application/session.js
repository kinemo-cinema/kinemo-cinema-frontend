const storageKey = 'kinemo-session';

export function clearSession() {
    sessionStorage.removeItem(storageKey);
    localStorage.removeItem('kinemo-authenticated');
}

export function saveSession(account) {
    sessionStorage.setItem(storageKey, JSON.stringify({
        id: account.id,
        username: account.username,
        token: account.token,
        expiresAt: account.expiresAt
    }));
}

export function getSession() {
    try {
        const account = JSON.parse(sessionStorage.getItem(storageKey) || 'null');
        if (!account?.token || !account.username || !Number.isFinite(Date.parse(account.expiresAt)) ||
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
