import React from 'react';
import { Alert, Transaction, User, type Api } from './api';

export type ConsoleProps = { demo: boolean; user: User; logout: () => Promise<void>; api: Api; transactions: Transaction[]; alerts: Alert[]; setAlerts: React.Dispatch<React.SetStateAction<Alert[]>>; onCreate: (t: Transaction) => void };
