import { mountVeloDom } from 'velodom/vite';
import { createValidationPlugin, createProgressiveFormsPlugin } from 'velodom';
await mountVeloDom({plugins:[createValidationPlugin(),createProgressiveFormsPlugin()]});
