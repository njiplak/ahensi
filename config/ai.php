<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Provider
    |--------------------------------------------------------------------------
    |
    | The default AI provider to use for agent interactions.
    |
    */
    'default' => env('AI_PROVIDER', 'anthropic'),

    /*
    |--------------------------------------------------------------------------
    | Providers
    |--------------------------------------------------------------------------
    |
    | Configuration for each AI provider. Add new providers here as needed.
    |
    */
    'providers' => [
        'anthropic' => [
            'api_key' => env('ANTHROPIC_API_KEY'),
            'base_url' => env('ANTHROPIC_BASE_URL', 'https://api.anthropic.com'),
            'api_version' => env('ANTHROPIC_API_VERSION', '2023-06-01'),
            'model' => env('ANTHROPIC_MODEL', 'claude-sonnet-4-20250514'),
            'max_tokens' => (int) env('ANTHROPIC_MAX_TOKENS', 4096),
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Agent Defaults
    |--------------------------------------------------------------------------
    |
    | Default settings applied to all agents unless overridden.
    |
    */
    'agent_defaults' => [
        'temperature' => 0.7,
        'max_tokens' => 4096,
    ],

];
