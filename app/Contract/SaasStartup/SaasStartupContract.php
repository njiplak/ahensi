<?php

namespace App\Contract\SaasStartup;

use App\Contract\BaseContract;

interface SaasStartupContract extends BaseContract
{
    public function createWithSections(array $payloads): mixed;

    public function findWithSections(int $id): mixed;

    public function updateSection(int $id, string $section, array $content, string $status): mixed;

    public function advanceStatus(int $id): mixed;
}
