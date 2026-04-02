<?php

namespace App\Http\Controllers\Invoice;

use App\Contract\Invoice\InvoiceContract;
use App\Http\Controllers\Controller;
use Barryvdh\DomPDF\Facade\Pdf;
use Inertia\Inertia;

class PublicInvoiceController extends Controller
{
    protected InvoiceContract $service;

    public function __construct(InvoiceContract $service)
    {
        $this->service = $service;
    }

    public function show($token)
    {
        $this->service->markAsViewed($token);
        $invoice = $this->service->findByToken($token);

        if ($invoice instanceof \Exception) {
            abort(404);
        }

        return Inertia::render('invoice/public', [
            'invoice' => $invoice,
        ]);
    }

    public function downloadPdf($token)
    {
        $invoice = $this->service->findByToken($token);

        if ($invoice instanceof \Exception) {
            abort(404);
        }

        $pdf = Pdf::loadView('pdf.invoice', ['invoice' => $invoice]);

        return $pdf->download("invoice-{$invoice->code}.pdf");
    }
}
