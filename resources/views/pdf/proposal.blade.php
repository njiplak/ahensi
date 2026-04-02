<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Proposal {{ $proposal->code }}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 12px; color: #1a1a1a; line-height: 1.5; }
        .container { padding: 40px; }
        .header { margin-bottom: 30px; border-bottom: 2px solid #111; padding-bottom: 20px; }
        .header h1 { font-size: 24px; margin-bottom: 4px; }
        .header .code { font-size: 14px; color: #666; }
        .meta-table { width: 100%; margin-bottom: 30px; }
        .meta-table td { padding: 4px 0; vertical-align: top; }
        .meta-table .label { color: #666; width: 120px; font-weight: 600; }
        .summary { margin-bottom: 30px; padding: 15px; background: #f9f9f9; border-radius: 4px; }
        .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .items-table th { background: #111; color: #fff; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
        .items-table th:nth-child(4), .items-table th:nth-child(5), .items-table th:nth-child(6) { text-align: right; }
        .items-table td { padding: 10px 12px; border-bottom: 1px solid #eee; }
        .items-table td:nth-child(4), .items-table td:nth-child(5), .items-table td:nth-child(6) { text-align: right; }
        .items-table .desc { font-size: 11px; color: #666; margin-top: 2px; }
        .totals { width: 300px; margin-left: auto; margin-bottom: 30px; }
        .totals table { width: 100%; }
        .totals td { padding: 6px 0; }
        .totals .label { text-align: right; padding-right: 15px; color: #666; }
        .totals .value { text-align: right; font-weight: 600; }
        .totals .grand-total td { border-top: 2px solid #111; font-size: 16px; padding-top: 10px; }
        .terms { margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; }
        .terms h3 { font-size: 13px; margin-bottom: 8px; color: #333; }
        .terms p { color: #666; white-space: pre-wrap; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #999; font-size: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{{ $proposal->title }}</h1>
            <span class="code">{{ $proposal->code }}</span>
        </div>

        <table class="meta-table">
            <tr>
                <td class="label">Client</td>
                <td>{{ $proposal->client->name }}</td>
                <td class="label">Date</td>
                <td>{{ $proposal->created_at->format('d M Y') }}</td>
            </tr>
            <tr>
                <td class="label">Status</td>
                <td>{{ ucfirst(str_replace('_', ' ', $proposal->status)) }}</td>
                <td class="label">Valid Until</td>
                <td>{{ $proposal->valid_until ? $proposal->valid_until->format('d M Y') : '-' }}</td>
            </tr>
        </table>

        @if($proposal->summary)
        <div class="summary">
            {{ $proposal->summary }}
        </div>
        @endif

        <table class="items-table">
            <thead>
                <tr>
                    <th style="width: 30px;">#</th>
                    <th>Item</th>
                    <th>Unit</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Amount</th>
                </tr>
            </thead>
            <tbody>
                @foreach($proposal->items as $index => $item)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>
                        {{ $item->title }}
                        @if($item->description)
                        <div class="desc">{{ $item->description }}</div>
                        @endif
                    </td>
                    <td>{{ ucfirst(str_replace('_', ' ', $item->unit)) }}</td>
                    <td>{{ number_format($item->quantity, $item->quantity == floor($item->quantity) ? 0 : 2) }}</td>
                    <td>Rp {{ number_format($item->unit_price, 0, ',', '.') }}</td>
                    <td>Rp {{ number_format($item->quantity * $item->unit_price, 0, ',', '.') }}</td>
                </tr>
                @endforeach
            </tbody>
        </table>

        <div class="totals">
            <table>
                <tr>
                    <td class="label">Subtotal</td>
                    <td class="value">Rp {{ number_format($proposal->subtotal, 0, ',', '.') }}</td>
                </tr>
                @if($proposal->discount_type !== 'none' && $proposal->discount_amount > 0)
                <tr>
                    <td class="label">
                        Discount
                        @if($proposal->discount_type === 'percentage')
                        ({{ number_format($proposal->discount_value, 0) }}%)
                        @endif
                    </td>
                    <td class="value">-Rp {{ number_format($proposal->discount_amount, 0, ',', '.') }}</td>
                </tr>
                @endif
                @if($proposal->tax_rate > 0)
                <tr>
                    <td class="label">Tax (PPN {{ number_format($proposal->tax_rate, 0) }}%)</td>
                    <td class="value">Rp {{ number_format($proposal->tax_amount, 0, ',', '.') }}</td>
                </tr>
                @endif
                <tr class="grand-total">
                    <td class="label">Total</td>
                    <td class="value">Rp {{ number_format($proposal->total, 0, ',', '.') }}</td>
                </tr>
            </table>
        </div>

        @if($proposal->terms)
        <div class="terms">
            <h3>Terms & Conditions</h3>
            <p>{{ $proposal->terms }}</p>
        </div>
        @endif

        <div class="footer">
            Generated on {{ now()->format('d M Y H:i') }}
        </div>
    </div>
</body>
</html>
