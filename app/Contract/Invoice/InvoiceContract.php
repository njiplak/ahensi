<?php

namespace App\Contract\Invoice;

use App\Contract\BaseContract;

interface InvoiceContract extends BaseContract
{
    public function createWithItems(array $payloads, array $items): mixed;
    public function updateWithItems(int $id, array $payloads, array $items): mixed;
    public function findByToken(string $token): mixed;
    public function markAsSent(int $id): mixed;
    public function markAsViewed(string $token): mixed;
    public function markAsPaid(int $id, array $paymentData): mixed;
    public function cancel(int $id): mixed;
    public function createFromBilling(array $payloads, array $items, array $timeEntryIds = [], array $milestoneIds = [], array $expenseIds = []): mixed;
}
