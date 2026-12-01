import { BaseApi } from '../../shared/infrastructure/base-api.js';
import { SubscriptionAssembler } from '../application/subscription.assembler';

export class SubscriptionApiService extends BaseApi {
    async getSubscriptions() {
        const response = await this.http.get('/subscriptions');
        return response.data.map(item => SubscriptionAssembler.toEntity(item));
    }

    async createSubscription(subscriptionData) {
        const resource = SubscriptionAssembler.toResource(subscriptionData);
        const response = await this.http.post('/subscriptions', resource);
        return SubscriptionAssembler.toEntity(response.data);
    }
}
