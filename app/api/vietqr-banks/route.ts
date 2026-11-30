import { NextResponse } from 'next/server';
import { getVietQrBanks } from '@/lib/vietqr-bank-directory';

export const revalidate = 86_400;

export async function GET() {
  try {
    const banks = (await getVietQrBanks()).filter(bank => bank.logo);
    return NextResponse.json({ data: banks }, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=3600' } });
  } catch {
    return NextResponse.json({ error: 'BANK_DIRECTORY_UNAVAILABLE' }, { status: 502 });
  }
}
