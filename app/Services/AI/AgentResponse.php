<?php

namespace App\Services\AI;

class AgentResponse
{
    public function __construct(
        public readonly string $content,
        public readonly string $model,
        public readonly string $stopReason,
        public readonly int $inputTokens,
        public readonly int $outputTokens,
        public readonly ?array $structured = null,
    ) {}

    public static function fromApiResponse(array $response): self
    {
        $content = '';
        foreach ($response['content'] ?? [] as $block) {
            if ($block['type'] === 'text') {
                $content .= $block['text'];
            }
        }

        return new self(
            content: $content,
            model: $response['model'] ?? '',
            stopReason: $response['stop_reason'] ?? '',
            inputTokens: $response['usage']['input_tokens'] ?? 0,
            outputTokens: $response['usage']['output_tokens'] ?? 0,
        );
    }

    public function withStructured(array $data): self
    {
        return new self(
            content: $this->content,
            model: $this->model,
            stopReason: $this->stopReason,
            inputTokens: $this->inputTokens,
            outputTokens: $this->outputTokens,
            structured: $data,
        );
    }

    public function json(): ?array
    {
        if ($this->structured !== null) {
            return $this->structured;
        }

        $content = $this->content;

        // Extract JSON from markdown code blocks if present
        if (preg_match('/```(?:json)?\s*\n?(.*?)\n?\s*```/s', $content, $matches)) {
            $content = $matches[1];
        }

        $decoded = json_decode(trim($content), true);

        return json_last_error() === JSON_ERROR_NONE ? $decoded : null;
    }

    public function totalTokens(): int
    {
        return $this->inputTokens + $this->outputTokens;
    }
}
