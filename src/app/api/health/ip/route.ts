import { NextResponse } from 'next/server';
import { clientIpFrom } from '@/lib/server-config';

/**
 * Setup aid, off unless IP_DIAGNOSTICS=true: shows which headers carry your IP to this app
 * and what CLIENT_IP_SOURCE currently picks, so it can be set right for the host. It only
 * reports the caller's own request back to them.
 */
export function GET(request: Request) {
  if (process.env.IP_DIAGNOSTICS !== 'true') {
    return NextResponse.json({ message: 'Not found' }, { status: 404 });
  }
  return NextResponse.json({
    clientIpSource: process.env.CLIENT_IP_SOURCE || 'x-real-ip (default)',
    pickedIp: clientIpFrom(request),
    headers: {
      'x-real-ip': request.headers.get('x-real-ip'),
      'x-forwarded-for': request.headers.get('x-forwarded-for'),
      'cf-connecting-ip': request.headers.get('cf-connecting-ip'),
      forwarded: request.headers.get('forwarded'),
    },
  });
}
