<?php

namespace App\Services\AI;

use Exception;

abstract class Agent
{
    protected AnthropicClient $client;

    /** @var Message[] */
    protected array $conversation = [];

    protected ?string $model = null;
    protected ?int $maxTokens = null;
    protected float $temperature = 0.7;

    public function __construct(AnthropicClient $client)
    {
        $this->client = $client;
        $this->temperature = config('ai.agent_defaults.temperature', 0.7);
        $this->maxTokens = config('ai.agent_defaults.max_tokens', 4096);
    }

    /**
     * The system prompt that defines this agent's personality and capabilities.
     */
    abstract protected function systemPrompt(): string;

    /**
     * A human-readable name for this agent.
     */
    abstract public function name(): string;

    /**
     * A short description of what this agent does.
     */
    abstract public function description(): string;

    /**
     * Send a message to the agent and get a response.
     */
    public function send(string $message): AgentResponse
    {
        $this->conversation[] = Message::user($message);

        $response = $this->client->messages(
            messages: $this->conversation,
            system: $this->systemPrompt(),
            model: $this->model,
            maxTokens: $this->maxTokens,
            temperature: $this->temperature,
        );

        $this->conversation[] = Message::assistant($response->content);

        return $response;
    }

    /**
     * Send a message and parse the response as JSON.
     *
     * @throws Exception if the response is not valid JSON
     */
    public function sendJson(string $message): AgentResponse
    {
        $response = $this->send($message);

        $json = $response->json();

        if ($json === null) {
            throw new Exception("Agent '{$this->name()}' returned non-JSON response: " . substr($response->content, 0, 200));
        }

        return $response->withStructured($json);
    }

    /**
     * Ask a one-shot question (no conversation history).
     */
    public function ask(string $message): AgentResponse
    {
        return $this->client->messages(
            messages: [Message::user($message)],
            system: $this->systemPrompt(),
            model: $this->model,
            maxTokens: $this->maxTokens,
            temperature: $this->temperature,
        );
    }

    /**
     * Ask a one-shot question and parse as JSON.
     *
     * @throws Exception if the response is not valid JSON
     */
    public function askJson(string $message): AgentResponse
    {
        $response = $this->ask($message);

        $json = $response->json();

        if ($json === null) {
            throw new Exception("Agent '{$this->name()}' returned non-JSON response: " . substr($response->content, 0, 200));
        }

        return $response->withStructured($json);
    }

    /**
     * Inject context messages into the conversation before the next send().
     *
     * @param Message[] $messages
     */
    public function withContext(array $messages): static
    {
        foreach ($messages as $message) {
            $this->conversation[] = $message;
        }

        return $this;
    }

    /**
     * Reset the conversation history.
     */
    public function reset(): static
    {
        $this->conversation = [];

        return $this;
    }

    /**
     * Override the model for this agent instance.
     */
    public function useModel(string $model): static
    {
        $this->model = $model;

        return $this;
    }

    /**
     * Override the temperature for this agent instance.
     */
    public function useTemperature(float $temperature): static
    {
        $this->temperature = $temperature;

        return $this;
    }

    /**
     * Get the current conversation history.
     *
     * @return Message[]
     */
    public function getConversation(): array
    {
        return $this->conversation;
    }
}
