<?php

namespace App\Services\AI;

use Exception;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AnthropicClient
{
    private string $apiKey;
    private string $baseUrl;
    private string $apiVersion;
    private string $defaultModel;
    private int $defaultMaxTokens;

    public function __construct()
    {
        $config = config('ai.providers.anthropic');

        $this->apiKey = $config['api_key'] ?? '';
        $this->baseUrl = $config['base_url'];
        $this->apiVersion = $config['api_version'];
        $this->defaultModel = $config['model'];
        $this->defaultMaxTokens = $config['max_tokens'];
    }

    /**
     * Send a message to the Anthropic Messages API.
     *
     * @param array<Message> $messages
     * @param string|null $system  System prompt
     * @param string|null $model   Model override
     * @param int|null $maxTokens  Max tokens override
     * @param float $temperature
     * @return AgentResponse
     *
     * @throws Exception
     */
    public function messages(
        array $messages,
        ?string $system = null,
        ?string $model = null,
        ?int $maxTokens = null,
        float $temperature = 0.7,
    ): AgentResponse {
        if (empty($this->apiKey)) {
            throw new Exception('ANTHROPIC_API_KEY is not configured. Set it in your .env file.');
        }

        $payload = [
            'model' => $model ?? $this->defaultModel,
            'max_tokens' => $maxTokens ?? $this->defaultMaxTokens,
            'temperature' => $temperature,
            'messages' => array_map(fn (Message $m) => $m->toArray(), $messages),
        ];

        if ($system !== null) {
            $payload['system'] = $system;
        }

        try {
            $response = Http::withHeaders([
                'x-api-key' => $this->apiKey,
                'anthropic-version' => $this->apiVersion,
                'content-type' => 'application/json',
            ])
                ->timeout(120)
                ->retry(2, 1000, fn ($exception) => $exception instanceof ConnectionException)
                ->post("{$this->baseUrl}/v1/messages", $payload);

            if ($response->failed()) {
                $error = $response->json('error.message', $response->body());
                Log::error('Anthropic API error', [
                    'status' => $response->status(),
                    'error' => $error,
                ]);
                throw new Exception("Anthropic API error ({$response->status()}): {$error}");
            }

            return AgentResponse::fromApiResponse($response->json());
        } catch (ConnectionException $e) {
            Log::error('Anthropic API connection failed', ['error' => $e->getMessage()]);
            throw new Exception('Failed to connect to Anthropic API: ' . $e->getMessage());
        }
    }

    /**
     * Send a single prompt (convenience method).
     */
    public function ask(
        string $prompt,
        ?string $system = null,
        ?string $model = null,
        float $temperature = 0.7,
    ): AgentResponse {
        return $this->messages(
            messages: [Message::user($prompt)],
            system: $system,
            model: $model,
            temperature: $temperature,
        );
    }
}
