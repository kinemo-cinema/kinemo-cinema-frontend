import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { clearSession, getSession, saveSession } from '../application/session.js';

const authenticationTimeout = Math.max(Number(import.meta.env.VITE_API_TIMEOUT_MS) || 15000, 90000);

export class AuthenticationApi extends BaseApi {
    async refreshAccount() {
        const account = getSession();
        if (!account) return null;
        const response = await this.http.get('/users/me', { timeout: authenticationTimeout });
        saveSession({ ...account, ...response.data });
        return getSession();
    }

    async signIn(username, password) {
        const response = await this.http.post('/tokens', { username, password }, { timeout: authenticationTimeout });
        saveSession(response.data);
        return response.data;
    }

    async signUp(username, password) {
        await this.http.post('/users', { username, password }, { timeout: authenticationTimeout });
        try {
            return await this.signIn(username, password);
        } catch (error) {
            error.accountCreated = true;
            throw error;
        }
    }

    async signOut() {
        try {
            await this.http.delete('/tokens/current');
        } finally {
            clearSession();
        }
    }
}
