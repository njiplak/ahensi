<?php

namespace App\Service\Proposal;

use App\Contract\Proposal\ProposalContract;
use App\Models\Lead;
use App\Models\Proposal;
use App\Models\ProposalVersion;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class ProposalService extends BaseService implements ProposalContract
{
    protected array $relation = ['client', 'lead', 'items', 'creator', 'project', 'versions.creator'];

    public function __construct(Proposal $model)
    {
        parent::__construct($model);
    }

    public function createWithItems(array $payloads, array $items): mixed
    {
        try {
            DB::beginTransaction();

            $proposal = $this->model->create($payloads);

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $proposal->items()->create($item);
            }

            DB::commit();

            return $proposal->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function updateWithItems(int $id, array $payloads, array $items): mixed
    {
        try {
            DB::beginTransaction();

            $proposal = $this->model->with('items')->findOrFail($id);

            if ($proposal->status !== 'draft') {
                $this->createVersionSnapshot($proposal);
            }

            $proposal->update($payloads);

            $proposal->items()->delete();

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $proposal->items()->create($item);
            }

            DB::commit();

            return $proposal->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    private function createVersionSnapshot(Proposal $proposal): void
    {
        $nextVersion = ProposalVersion::where('proposal_id', $proposal->id)->max('version') + 1;

        $snapshot = [
            'title' => $proposal->title,
            'summary' => $proposal->summary,
            'status' => $proposal->status,
            'valid_until' => $proposal->valid_until?->toDateString(),
            'terms' => $proposal->terms,
            'notes' => $proposal->notes,
            'discount_type' => $proposal->discount_type,
            'discount_value' => $proposal->discount_value,
            'tax_rate' => $proposal->tax_rate,
            'subtotal' => $proposal->subtotal,
            'discount_amount' => $proposal->discount_amount,
            'tax_amount' => $proposal->tax_amount,
            'total' => $proposal->total,
            'total_estimated_hours' => $proposal->total_estimated_hours,
            'total_estimated_cost' => $proposal->total_estimated_cost,
            'items' => $proposal->items->map(fn ($item) => [
                'title' => $item->title,
                'description' => $item->description,
                'quantity' => $item->quantity,
                'unit' => $item->unit,
                'unit_price' => $item->unit_price,
                'estimated_hours' => $item->estimated_hours,
                'cost_rate' => $item->cost_rate,
            ])->all(),
        ];

        ProposalVersion::create([
            'proposal_id' => $proposal->id,
            'version' => $nextVersion,
            'snapshot' => $snapshot,
            'created_by' => auth()->id(),
        ]);
    }

    public function findByToken(string $token): mixed
    {
        try {
            return $this->model
                ->with($this->relation)
                ->where('token', $token)
                ->firstOrFail();
        } catch (Exception $e) {
            return $e;
        }
    }

    public function markAsSent(int $id): mixed
    {
        try {
            DB::beginTransaction();

            $proposal = $this->model->findOrFail($id);
            $proposal->update([
                'status' => 'sent',
                'sent_at' => now(),
            ]);

            DB::commit();

            return $proposal->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function markAsViewed(string $token): mixed
    {
        try {
            $proposal = $this->model->where('token', $token)->firstOrFail();

            if (is_null($proposal->viewed_at) && $proposal->status === 'sent') {
                $proposal->update([
                    'status' => 'viewed',
                    'viewed_at' => now(),
                ]);
            }

            return $proposal;
        } catch (Exception $e) {
            return $e;
        }
    }

    public function accept(string $token): mixed
    {
        try {
            DB::beginTransaction();

            $proposal = $this->model->where('token', $token)->firstOrFail();
            $proposal->update([
                'status' => 'accepted',
                'accepted_at' => now(),
            ]);

            if ($proposal->lead_id) {
                Lead::where('id', $proposal->lead_id)->update(['status' => 'won']);
            }

            DB::commit();

            return $proposal->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function reject(string $token, ?string $reason): mixed
    {
        try {
            DB::beginTransaction();

            $proposal = $this->model->where('token', $token)->firstOrFail();
            $proposal->update([
                'status' => 'rejected',
                'rejected_at' => now(),
                'rejection_reason' => $reason,
            ]);

            if ($proposal->lead_id) {
                Lead::where('id', $proposal->lead_id)->update(['status' => 'lost']);
            }

            DB::commit();

            return $proposal->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
