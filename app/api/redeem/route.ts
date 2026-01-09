import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const { pid, couponCode } = await request.json();

        if (!pid || !couponCode) {
            return NextResponse.json({ success: false, message: 'Missing PID or Coupon Code' }, { status: 400 });
        }

        // Construct URL for Netmarble API
        // GET /api/coupon/reward?gameCode=tskgb&couponCode=...&pid=...
        const netmarbleUrl = `https://coupon.netmarble.com/api/coupon/reward?gameCode=tskgb&couponCode=${encodeURIComponent(couponCode)}&langCd=EN_US&pid=${encodeURIComponent(pid)}`;

        const response = await fetch(netmarbleUrl, {
            method: 'GET', // Based on user research, it's GET
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Referer': 'https://coupon.netmarble.com/tskgb',
                'Origin': 'https://coupon.netmarble.com'
            }
        });

        const data = await response.json();

        // Map Netmarble response to our format
        // Success criteria: resultCode 'SUCCESS' or 200, or errorCode specific checks
        const isSuccess = (data.resultCode === 'SUCCESS' || data.resultCode === 200 || data.httpStatus === 200) && (!data.errorCode || data.errorCode === 0);

        // Sometimes Netmarble returns 200 but has internal "errorCode": ...

        return NextResponse.json({
            success: isSuccess,
            data: data
        });

    } catch (error) {
        console.error('Proxy Error:', error);
        return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 });
    }
}
