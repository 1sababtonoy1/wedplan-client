const BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export const checkoutVerify = async (sessionId: string)=>{
    const response = await fetch(`${BASE_URL}/payments/checkout-verify`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ sessionId }),
    });
}