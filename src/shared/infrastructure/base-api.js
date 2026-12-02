import axios from 'axios';
import { clearSession, getSession } from '../../iam/application/session.js';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const apiTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS) || 15000;

export class BaseApi {
    #http;

    constructor() {
        this.#http = axios.create({
            baseURL: apiBaseUrl,
            timeout: apiTimeout,
            headers: { Accept: 'application/json' }
        });

        this.#http.interceptors.request.use(config => {
            const account = getSession();

            if (account) {
                config.headers.Authorization = `Bearer ${account.token}`;
            }

            config.headers['Accept-Language'] =
                localStorage.getItem('kinemo-language') || 'en';

            return config;
        });

        this.#http.interceptors.response.use(
            response => response,
            error => {
                const problem = error.response?.data;

                if (problem && typeof problem === 'object') {
                    error.message = problem.errors
                        ? Object.values(problem.errors).flat().join(' ')
                        : problem.detail ||
                        problem.title ||
                        problem.message ||
                        error.message;
                }

                const method = error.config?.method?.toLowerCase();
                const url = error.config?.url;

                const anonymous =
                    (method === 'post' &&
                        ['/tokens', '/users', '/users/manager-password'].includes(url)) ||
                    (method === 'get' &&
                        url === '/subscription-plans');

                if (error.response?.status === 401 && !anonymous) {
                    clearSession();
                    window.dispatchEvent(
                        new Event('kinemo-session-expired')
                    );
                }

                return Promise.reject(error);
            }
        );
    }

    get http() {
        return this.#http;
    }
}
