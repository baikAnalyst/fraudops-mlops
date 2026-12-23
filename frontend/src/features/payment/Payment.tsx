import { Transaction, type Api } from '../../shared/api';
import { PaymentCheck } from './PaymentCheck';

export function Payment({ demo, api, onCreate }: { demo: boolean; api: Api; onCreate: (t: Transaction) => void }) {
  return <><PaymentCheck /></>;
}
