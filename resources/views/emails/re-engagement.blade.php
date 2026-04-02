<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 15px; color: #1a1a1a; line-height: 1.6; margin: 0; padding: 0; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .card { background: #fff; border-radius: 12px; padding: 32px; box-shadow: 0 1px 3px rgba(0,0,0,0.08); }
        h1 { font-size: 22px; margin: 0 0 16px; color: #111; }
        p { margin: 0 0 14px; color: #444; }
        .highlight { color: #2563eb; font-weight: 600; }
        .btn { display: inline-block; padding: 12px 24px; background: #111; color: #fff !important; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 8px; }
        .footer { margin-top: 24px; font-size: 13px; color: #999; text-align: center; }
    </style>
</head>
<body>
<div class="container">
    <div class="card">
        <h1>Hello, {{ $client->contact_person ?? $client->name }}!</h1>

        <p>It's been <span class="highlight">{{ $inactiveDays }} days</span> since our last project together. We wanted to reach out and see how things are going.</p>

        <p>We'd love to explore how we can help you with your next initiative — whether it's a new project, ongoing support, or just a conversation about what's ahead.</p>

        @if($portalUrl)
        <p>You can always check your project history and documents in your client portal:</p>
        <a href="{{ $portalUrl }}" class="btn">Visit Your Portal</a>
        @endif

        <p style="margin-top: 20px;">Looking forward to reconnecting!</p>
    </div>

    <div class="footer">
        Sent by {{ config('app.name') }}
    </div>
</div>
</body>
</html>
