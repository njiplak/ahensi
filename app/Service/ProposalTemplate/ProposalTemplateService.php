<?php

namespace App\Service\ProposalTemplate;

use App\Contract\ProposalTemplate\ProposalTemplateContract;
use App\Models\Proposal;
use App\Models\ProposalTemplate;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class ProposalTemplateService extends BaseService implements ProposalTemplateContract
{
    protected array $relation = ['items', 'creator'];

    public function __construct(ProposalTemplate $model)
    {
        parent::__construct($model);
    }

    public function createWithItems(array $payloads, array $items): mixed
    {
        try {
            DB::beginTransaction();

            $template = $this->model->create($payloads);

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $template->items()->create($item);
            }

            DB::commit();

            return $template->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function updateWithItems(int $id, array $payloads, array $items): mixed
    {
        try {
            DB::beginTransaction();

            $template = $this->model->findOrFail($id);
            $template->update($payloads);

            $template->items()->delete();

            foreach ($items as $index => $item) {
                $item['sort_order'] = $item['sort_order'] ?? $index;
                $template->items()->create($item);
            }

            DB::commit();

            return $template->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function createFromProposal(int $proposalId): mixed
    {
        try {
            DB::beginTransaction();

            $proposal = Proposal::with('items')->findOrFail($proposalId);

            $template = $this->model->create([
                'name' => $proposal->title,
                'description' => $proposal->summary,
                'terms' => $proposal->terms,
                'notes' => $proposal->notes,
                'discount_type' => $proposal->discount_type,
                'discount_value' => $proposal->discount_value,
                'tax_rate' => $proposal->tax_rate,
                'created_by' => auth()->id(),
            ]);

            foreach ($proposal->items as $index => $item) {
                $template->items()->create([
                    'service_id' => $item->service_id,
                    'title' => $item->title,
                    'description' => $item->description,
                    'quantity' => $item->quantity,
                    'unit' => $item->unit,
                    'unit_price' => $item->unit_price,
                    'estimated_hours' => $item->estimated_hours,
                    'cost_rate' => $item->cost_rate,
                    'sort_order' => $item->sort_order ?? $index,
                ]);
            }

            DB::commit();

            return $template->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
