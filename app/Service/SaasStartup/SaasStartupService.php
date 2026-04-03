<?php

namespace App\Service\SaasStartup;

use App\Contract\SaasStartup\SaasStartupContract;
use App\Models\SaasStartup;
use App\Models\SaasStartupSection;
use App\Service\BaseService;
use Exception;
use Illuminate\Support\Facades\DB;

class SaasStartupService extends BaseService implements SaasStartupContract
{
    protected array $relation = ['lead', 'creator', 'sections'];

    public function __construct(SaasStartup $model)
    {
        parent::__construct($model);
    }

    public function createWithSections(array $payloads): mixed
    {
        try {
            DB::beginTransaction();

            $startup = $this->model->create($payloads);

            $now = now();
            $sections = array_map(fn (string $key) => [
                'saas_startup_id' => $startup->id,
                'section' => $key,
                'content' => null,
                'status' => 'not_started',
                'notes' => null,
                'completed_at' => null,
                'created_at' => $now,
                'updated_at' => $now,
            ], SaasStartup::SECTION_KEYS);

            SaasStartupSection::insert($sections);

            DB::commit();

            return $startup->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function findWithSections(int $id): mixed
    {
        try {
            return $this->model
                ->with($this->relation)
                ->findOrFail($id);
        } catch (Exception $e) {
            return $e;
        }
    }

    public function updateSection(int $id, string $section, array $content, string $status): mixed
    {
        try {
            if (!in_array($section, SaasStartup::SECTION_KEYS)) {
                throw new Exception("Invalid section: {$section}");
            }

            DB::beginTransaction();

            $startup = $this->model->findOrFail($id);

            $sectionModel = $startup->sections()->where('section', $section)->firstOrFail();

            $sectionModel->update([
                'content' => $content,
                'status' => $status,
                'completed_at' => $status === 'completed' ? now() : null,
            ]);

            // Advance current_section to the next incomplete section
            $startup->load('sections');
            $nextIncomplete = $startup->sections
                ->where('status', '!=', 'completed')
                ->first();

            if ($nextIncomplete) {
                $startup->update(['current_section' => $nextIncomplete->section]);
            }

            DB::commit();

            return $startup->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }

    public function advanceStatus(int $id): mixed
    {
        try {
            DB::beginTransaction();

            $startup = $this->model->with('sections')->findOrFail($id);

            $completedSections = $startup->sections->where('status', 'completed')->pluck('section')->toArray();

            $discoveryComplete = count(array_intersect($completedSections, SaasStartup::PHASES['discovery'])) === count(SaasStartup::PHASES['discovery']);
            $marketTestComplete = count(array_intersect($completedSections, SaasStartup::PHASES['market_test'])) === count(SaasStartup::PHASES['market_test']);
            $buildComplete = count(array_intersect($completedSections, SaasStartup::PHASES['build_and_scale'])) === count(SaasStartup::PHASES['build_and_scale']);

            $newStatus = match (true) {
                $buildComplete => 'growing',
                in_array('product_build', $completedSections) => 'launched',
                in_array('mvp_scope', $completedSections) => 'building',
                $discoveryComplete => 'validating',
                default => 'idea',
            };

            $startup->update(['status' => $newStatus]);

            DB::commit();

            return $startup->fresh($this->relation);
        } catch (Exception $e) {
            DB::rollBack();
            return $e;
        }
    }
}
