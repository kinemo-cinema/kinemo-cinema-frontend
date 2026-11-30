import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { clearSession, getSession, saveSession } from '../application/session.js';

export class AuthenticationApi extends BaseApi {
    async refreshAccount() {
        const account = getSession();
        if (!account) return null;
        const response = await this.http.get('/users/me');
        saveSession({ ...account, ...response.data });
        return getSession();
    }

    async signIn(username, password) {
        const response = await this.http.post('/tokens', { username, password });
        saveSession(response.data);
        return response.data;
    }

    async signUp(username, password) {
        await this.http.post('/users', { username, password });
        return this.signIn(username, password);
    }

    async signOut() {
        try {
            await this.http.delete('/tokens/current');
        } finally {
            clearSession();
        }
    }
}
