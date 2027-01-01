import {log} from '../../shared/log.js';log('ts-data-module');export async function load(){log('ts-data-start');await Promise.resolve();log('ts-data-end');return {label:'TS fetched'};}
