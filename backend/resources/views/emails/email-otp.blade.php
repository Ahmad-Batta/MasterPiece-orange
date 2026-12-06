<!doctype html>
<html lang="{{ $language === 'ar' ? 'ar' : 'en' }}" dir="{{ $language === 'ar' ? 'rtl' : 'ltr' }}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;background:#FAF9F5;color:#1C221E;font-family:Arial,sans-serif;">
  <main style="max-width:520px;margin:32px auto;padding:24px;background:#fff;border:1px solid #E5E2D9;border-radius:12px;">
    <h1 style="margin:0 0 16px;color:#2B362E;font-size:24px;">CareerHub</h1>
    <p style="font-size:16px;line-height:1.75;">{{ $language === 'ar' ? 'استخدم الرمز التالي لتأكيد بريدك الإلكتروني:' : 'Use this code to verify your email address:' }}</p>
    <p style="margin:24px 0;font-size:32px;font-weight:bold;letter-spacing:8px;color:#2B362E;" dir="ltr">{{ $code }}</p>
    <p style="font-size:14px;line-height:1.75;">{{ $language === 'ar' ? 'ينتهي الرمز خلال 10 دقائق. إذا لم تطلبه، تجاهل هذه الرسالة.' : 'This code expires in 10 minutes. If you did not request it, ignore this email.' }}</p>
  </main>
</body>
</html>
