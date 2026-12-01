import type { VietQrBank, VietQrBankResponse } from './vietqr-bank-types';

export async function getVietQrBanks(): Promise<VietQrBank[]> {
  const response = await fetch('https://api.vietqr.io/v2/banks', { next: { revalidate: 86_400 } });
  if (!response.ok) throw new Error('BANK_DIRECTORY_UNAVAILABLE');
  const result = await response.json() as VietQrBankResponse;
  if (!Array.isArray(result.data)) throw new Error('BANK_DIRECTORY_INVALID');
  return result.data.filter(bank => bank.transferSupported === 1 && Boolean(bank.bin));
}
