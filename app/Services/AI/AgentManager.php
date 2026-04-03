<?php

namespace App\Services\AI;

use App\Services\AI\Agents\SaasDiscoveryAgent;
use Exception;
use Illuminate\Contracts\Container\Container;

class AgentManager
{
    private Container $container;

    /**
     * Registry of agent name → class.
     * Add new agents here as you build them.
     */
    private array $agents = [
        'saas-discovery' => SaasDiscoveryAgent::class,
    ];

    /** @var Agent[] */
    private array $resolved = [];

    public function __construct(Container $container)
    {
        $this->container = $container;
    }

    /**
     * Get an agent by name. Returns a fresh instance each call.
     *
     * @throws Exception
     */
    public function agent(string $name): Agent
    {
        if (!isset($this->agents[$name])) {
            throw new Exception("Unknown agent: '{$name}'. Registered agents: " . implode(', ', array_keys($this->agents)));
        }

        return $this->container->make($this->agents[$name]);
    }

    /**
     * Get or create a singleton agent instance (preserves conversation state).
     *
     * @throws Exception
     */
    public function session(string $name): Agent
    {
        if (!isset($this->resolved[$name])) {
            $this->resolved[$name] = $this->agent($name);
        }

        return $this->resolved[$name];
    }

    /**
     * Register a new agent class at runtime.
     */
    public function register(string $name, string $agentClass): void
    {
        $this->agents[$name] = $agentClass;
    }

    /**
     * List all registered agent names.
     */
    public function available(): array
    {
        return array_keys($this->agents);
    }

    /**
     * List all agents with their metadata.
     */
    public function catalog(): array
    {
        $catalog = [];

        foreach ($this->agents as $name => $class) {
            $agent = $this->agent($name);
            $catalog[] = [
                'name' => $name,
                'label' => $agent->name(),
                'description' => $agent->description(),
            ];
        }

        return $catalog;
    }
}
