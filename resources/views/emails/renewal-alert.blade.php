<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1a1a1a; line-height: 1.6; margin: 0; padding: 0; }
        .container { max-width: 600px; margin: 0 auto; padding: 40px 20px; }
        .header { margin-bottom: 30px; }
        .header h1 { font-size: 20px; margin: 0; }
        .details { background: #f9fafb; border-radius: 8px; padding: 20px; margin: 20px 0; }
        .details table { width: 100%; border-collapse: collapse; }
        .details td { padding: 6px 0; font-size: 14px; }
        .details td:first-child { color: #6b7280; }
        .details td:last-child { text-align: right; font-weight: 600; }
        .urgency { display: inline-block; padding: 4px 12px; border-radius: 12px; font-size: 13px; font-weight: 600; }
        .urgency-high { background: #fef2f2; color: #dc2626; }
        .urgency-medium { background: #fffbeb; color: #d97706; }
        .urgency-low { background: #f0fdf4; color: #16a34a; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #9ca3af; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Contract Renewal Alert</h1>
            <p>
                <span class="urgency {{ $daysRemaining <= 7 ? 'urgency-high' : ($daysRemaining <= 14 ? 'urgency-medium' : 'urgency-low') }}">
                    {{ $daysRemaining }} days remaining
                </span>
            </p>
        </div>

        <div class="details">
            <table>
                <tr>
                    <td>Project</td>
                    <td>{{ $project->name }} ({{ $project->code }})</td>
                </tr>
                <tr>
                    <td>Client</td>
                    <td>{{ $project->client?->name ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Type</td>
                    <td style="text-transform: capitalize;">{{ str_replace('_', ' ', $project->type) }}</td>
                </tr>
                <tr>
                    <td>Due Date</td>
                    <td>{{ $project->due_date?->format('d M Y') ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Status</td>
                    <td style="text-transform: capitalize;">{{ str_replace('_', ' ', $project->status) }}</td>
                </tr>
            </table>
        </div>

        <p>Consider reaching out to the client to discuss renewal, scope extension, or project closure.</p>

        <div class="footer">
            <p>{{ config('app.name') }}</p>
        </div>
    </div>
</body>
</html>
