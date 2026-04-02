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
        .amount { font-size: 24px; font-weight: 700; color: #dc2626; }
        .btn { display: inline-block; padding: 12px 24px; background: #2563eb; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin-top: 20px; }
        .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb; font-size: 12px; color: #9ca3af; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Payment Reminder</h1>
            <p>This is a friendly reminder that the following invoice is past due.</p>
        </div>

        <div class="details">
            <table>
                <tr>
                    <td>Invoice</td>
                    <td>{{ $invoice->code }}</td>
                </tr>
                <tr>
                    <td>Title</td>
                    <td>{{ $invoice->title }}</td>
                </tr>
                <tr>
                    <td>Issue Date</td>
                    <td>{{ $invoice->issue_date?->format('d M Y') ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Due Date</td>
                    <td style="color: #dc2626;">{{ $invoice->due_date?->format('d M Y') ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Amount Due</td>
                    <td class="amount">Rp {{ number_format($invoice->total, 0, ',', '.') }}</td>
                </tr>
            </table>
        </div>

        @if($invoice->bank_name)
        <div class="details">
            <table>
                <tr>
                    <td>Bank</td>
                    <td>{{ $invoice->bank_name }}</td>
                </tr>
                @if($invoice->bank_account_name)
                <tr>
                    <td>Account Name</td>
                    <td>{{ $invoice->bank_account_name }}</td>
                </tr>
                @endif
                @if($invoice->bank_account_number)
                <tr>
                    <td>Account Number</td>
                    <td>{{ $invoice->bank_account_number }}</td>
                </tr>
                @endif
            </table>
        </div>
        @endif

        <a href="{{ $publicUrl }}" class="btn">View Invoice</a>

        <div class="footer">
            <p>If you have already made this payment, please disregard this reminder.</p>
            <p>{{ config('app.name') }}</p>
        </div>
    </div>
</body>
</html>
