<?php

namespace App\Providers;

use App\Services\AI\AgentManager;
use App\Services\AI\AnthropicClient;
use Illuminate\Support\ServiceProvider;

class AIServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(AnthropicClient::class);
        $this->app->singleton(AgentManager::class);
    }

    public function boot(): void {}
}
