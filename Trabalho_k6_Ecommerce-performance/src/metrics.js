import { Counter, Rate, Trend } from 'k6/metrics';

export const businessSuccessRate = new Rate('business_success_rate');
export const flowDuration = new Trend('flow_duration', true);
export const registrationsCreated = new Counter('registrations_created');
