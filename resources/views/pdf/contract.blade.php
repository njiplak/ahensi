<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Contract {{ $contract->code }}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 12px; color: #1a1a1a; line-height: 1.6; }
        .container { padding: 40px; }
        .header { margin-bottom: 30px; border-bottom: 2px solid #111; padding-bottom: 20px; }
        .header h1 { font-size: 24px; margin-bottom: 4px; }
        .header .code { font-size: 14px; color: #666; }
        .meta-table { width: 100%; margin-bottom: 30px; }
        .meta-table td { padding: 4px 0; vertical-align: top; }
        .meta-table .label { color: #666; width: 140px; font-weight: 600; }
        .section { margin-bottom: 25px; }
        .section h3 { font-size: 14px; margin-bottom: 8px; color: #111; border-bottom: 1px solid #eee; padding-bottom: 6px; }
        .section p { white-space: pre-wrap; color: #333; }
        .signature { margin-top: 50px; padding-top: 20px; border-top: 1px solid #eee; }
        .signature .signed { color: #16a34a; font-weight: 600; }
        .signature .pending { color: #666; font-style: italic; }
        .value { font-size: 18px; font-weight: 700; color: #111; }
    </style>
</head>
<body>
<div class="container">
    <div class="header">
        <h1>{{ $contract->title }}</h1>
        <div class="code">{{ $contract->code }}</div>
    </div>

    <table class="meta-table">
        <tr>
            <td class="label">Client</td>
            <td>{{ $contract->client?->name }}</td>
            <td class="label">Status</td>
            <td>{{ ucfirst($contract->status) }}</td>
        </tr>
        <tr>
            <td class="label">Start Date</td>
            <td>{{ $contract->start_date?->format('d M Y') ?? '-' }}</td>
            <td class="label">End Date</td>
            <td>{{ $contract->end_date?->format('d M Y') ?? '-' }}</td>
        </tr>
        @if($contract->total_value)
        <tr>
            <td class="label">Contract Value</td>
            <td colspan="3" class="value">IDR {{ number_format($contract->total_value, 0, ',', '.') }}</td>
        </tr>
        @endif
    </table>

    @if($contract->scope)
    <div class="section">
        <h3>Scope of Work</h3>
        <p>{{ $contract->scope }}</p>
    </div>
    @endif

    @if($contract->deliverables)
    <div class="section">
        <h3>Deliverables</h3>
        <p>{{ $contract->deliverables }}</p>
    </div>
    @endif

    @if($contract->timeline)
    <div class="section">
        <h3>Timeline</h3>
        <p>{{ $contract->timeline }}</p>
    </div>
    @endif

    @if($contract->payment_terms)
    <div class="section">
        <h3>Payment Terms</h3>
        <p>{{ $contract->payment_terms }}</p>
    </div>
    @endif

    <div class="signature">
        @if($contract->signed_at)
            <p class="signed">Signed by {{ $contract->signed_by }} on {{ $contract->signed_at->format('d M Y H:i') }}</p>
        @else
            <p class="pending">Awaiting signature</p>
        @endif
    </div>
</div>
</body>
</html>
