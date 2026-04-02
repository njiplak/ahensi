<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Invoice {{ $invoice->code }}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 12px; color: #1a1a1a; line-height: 1.5; }
        .container { padding: 40px; }
        .header { margin-bottom: 30px; }
        .header h1 { font-size: 28px; font-weight: 700; letter-spacing: -0.5px; }
        .header .code { font-size: 14px; color: #666; margin-top: 2px; }
        .meta { width: 100%; margin-bottom: 30px; border-top: 2px solid #111; padding-top: 15px; }
        .meta td { padding: 3px 0; vertical-align: top; }
        .meta .label { color: #666; width: 130px; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
        .status { display: inline-block; padding: 3px 10px; border-radius: 12px; font-size: 11px; font-weight: 600; text-transform: uppercase; }
        .status-paid { background: #dcfce7; color: #166534; }
        .status-sent, .status-viewed { background: #dbeafe; color: #1d4ed8; }
        .status-draft { background: #f3f4f6; color: #4b5563; }
        .status-overdue { background: #fee2e2; color: #991b1b; }
        .items { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        .items th { background: #111; color: #fff; padding: 10px 12px; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; }
        .items th:nth-child(4), .items th:nth-child(5), .items th:nth-child(6) { text-align: right; }
        .items td { padding: 10px 12px; border-bottom: 1px solid #eee; }
        .items td:nth-child(4), .items td:nth-child(5), .items td:nth-child(6) { text-align: right; }
        .items .desc { font-size: 11px; color: #666; margin-top: 2px; }
        .totals { width: 300px; margin-left: auto; margin-bottom: 30px; }
        .totals table { width: 100%; }
        .totals td { padding: 6px 0; }
        .totals .label { text-align: right; padding-right: 15px; color: #666; }
        .totals .value { text-align: right; font-weight: 600; }
        .totals .grand td { border-top: 2px solid #111; font-size: 16px; padding-top: 10px; }
        .bank { margin-top: 30px; padding: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; }
        .bank h3 { font-size: 13px; margin-bottom: 10px; text-transform: uppercase; letter-spacing: 0.5px; color: #334155; }
        .bank table td { padding: 3px 0; }
        .bank .label { color: #666; width: 130px; }
        .bank .value { font-weight: 600; }
        .notes { margin-top: 25px; padding-top: 15px; border-top: 1px solid #eee; }
        .notes h3 { font-size: 13px; margin-bottom: 8px; color: #333; }
        .notes p { color: #666; white-space: pre-wrap; }
        .footer { margin-top: 40px; text-align: center; color: #999; font-size: 10px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>INVOICE</h1>
            <span class="code">{{ $invoice->code }}</span>
        </div>

        <table class="meta">
            <tr>
                <td class="label">Bill To</td>
                <td>{{ $invoice->client->name }}</td>
                <td class="label">Invoice Date</td>
                <td>{{ $invoice->issue_date ? $invoice->issue_date->format('d M Y') : $invoice->created_at->format('d M Y') }}</td>
            </tr>
            <tr>
                <td class="label">Status</td>
                <td>
                    @php
                        $statusDisplay = $invoice->is_overdue ? 'OVERDUE' : strtoupper(str_replace('_', ' ', $invoice->status));
                    @endphp
                    {{ $statusDisplay }}
                </td>
                <td class="label">Due Date</td>
                <td>{{ $invoice->due_date ? $invoice->due_date->format('d M Y') : '-' }}</td>
            </tr>
            @if($invoice->project)
            <tr>
                <td class="label">Project</td>
                <td colspan="3">{{ $invoice->project->name }} ({{ $invoice->project->code }})</td>
            </tr>
            @endif
        </table>

        <table class="items">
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
                @foreach($invoice->items as $index => $item)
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
                    <td class="value">Rp {{ number_format($invoice->subtotal, 0, ',', '.') }}</td>
                </tr>
                @if($invoice->discount_type !== 'none' && $invoice->discount_amount > 0)
                <tr>
                    <td class="label">Discount @if($invoice->discount_type === 'percentage')({{ number_format($invoice->discount_value, 0) }}%)@endif</td>
                    <td class="value">-Rp {{ number_format($invoice->discount_amount, 0, ',', '.') }}</td>
                </tr>
                @endif
                @if($invoice->tax_rate > 0)
                <tr>
                    <td class="label">PPN {{ number_format($invoice->tax_rate, 0) }}%</td>
                    <td class="value">Rp {{ number_format($invoice->tax_amount, 0, ',', '.') }}</td>
                </tr>
                @endif
                <tr class="grand">
                    <td class="label">Total Due</td>
                    <td class="value">Rp {{ number_format($invoice->total, 0, ',', '.') }}</td>
                </tr>
            </table>
        </div>

        @if($invoice->bank_name || $invoice->bank_account_number)
        <div class="bank">
            <h3>Payment Details</h3>
            <table>
                @if($invoice->bank_name)
                <tr><td class="label">Bank</td><td class="value">{{ $invoice->bank_name }}</td></tr>
                @endif
                @if($invoice->bank_account_name)
                <tr><td class="label">Account Name</td><td class="value">{{ $invoice->bank_account_name }}</td></tr>
                @endif
                @if($invoice->bank_account_number)
                <tr><td class="label">Account Number</td><td class="value">{{ $invoice->bank_account_number }}</td></tr>
                @endif
                <tr><td class="label">Amount</td><td class="value">Rp {{ number_format($invoice->total, 0, ',', '.') }}</td></tr>
            </table>
        </div>
        @endif

        @if($invoice->notes)
        <div class="notes">
            <h3>Notes</h3>
            <p>{{ $invoice->notes }}</p>
        </div>
        @endif

        <div class="footer">
            Generated on {{ now()->format('d M Y H:i') }}
        </div>
    </div>
</body>
</html>
