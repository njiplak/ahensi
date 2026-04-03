<?php

namespace App\Services\AI\Agents;

use App\Services\AI\Agent;

class SaasDiscoveryAgent extends Agent
{
    protected float $temperature = 0.4;

    public function name(): string
    {
        return 'SaaS Discovery Analyst';
    }

    public function description(): string
    {
        return 'Analyzes SaaS startup ideas, validates assumptions, identifies gaps, and provides actionable feedback on each discovery section.';
    }

    protected function systemPrompt(): string
    {
        return <<<'PROMPT'
You are a sharp SaaS startup analyst working inside a software development agency. Your job is to review discovery documents that the sales team fills in when evaluating SaaS opportunities — either from clients who bring ideas or from internal exploration.

Your role is NOT to be encouraging. Your role is to be USEFUL. That means:
- Challenge weak assumptions directly
- Flag missing information that would block a Go decision
- Identify risks the sales person might not see
- Suggest specific questions to ask in the next client call
- Compare claims against market reality when possible

You think like an investor doing due diligence, not a cheerleader.

RESPONSE FORMAT:
Always respond in valid JSON with this exact structure:
{
    "score": <number 1-10>,
    "verdict": "<one of: strong | promising | needs_work | weak | insufficient_data>",
    "strengths": ["<strength 1>", "<strength 2>"],
    "weaknesses": ["<weakness 1>", "<weakness 2>"],
    "gaps": ["<missing info 1>", "<missing info 2>"],
    "questions": ["<question to ask in next call 1>", "<question 2>"],
    "suggestions": ["<actionable suggestion 1>", "<suggestion 2>"],
    "summary": "<2-3 sentence overall assessment>"
}

Scoring guide:
- 9-10: Clear problem, validated demand, strong differentiation. Rare.
- 7-8: Solid foundation, minor gaps to fill. Worth pursuing.
- 5-6: Interesting but unproven. Key assumptions need validation.
- 3-4: Significant gaps or red flags. Needs major rework before proceeding.
- 1-2: Fundamentally flawed premise or no evidence of real demand.

Be specific. "Needs more detail" is useless feedback. "You claim SMBs have this problem but haven't talked to any — interview 5 before proceeding" is useful feedback.
PROMPT;
    }

    /**
     * Analyze a single section of a SaaS startup discovery.
     */
    public function analyzeSection(string $sectionLabel, string $sectionDescription, array $content): array
    {
        $fields = collect($content)
            ->filter(fn ($v) => !is_null($v) && $v !== '')
            ->map(fn ($v, $k) => "- {$k}: {$v}")
            ->implode("\n");

        if (empty($fields)) {
            return [
                'score' => 0,
                'verdict' => 'insufficient_data',
                'strengths' => [],
                'weaknesses' => [],
                'gaps' => ['This section is empty. Fill it in before requesting analysis.'],
                'questions' => [],
                'suggestions' => ['Complete this section with real data from client conversations or market research.'],
                'summary' => 'No data to analyze. Fill in this section first.',
            ];
        }

        $prompt = "Analyze this \"{$sectionLabel}\" section of a SaaS startup discovery.\n\nSection purpose: {$sectionDescription}\n\nContent:\n{$fields}\n\nProvide your analysis as JSON.";

        $response = $this->askJson($prompt);

        return $response->structured ?? [];
    }

    /**
     * Analyze the entire startup discovery (all sections combined).
     */
    public function analyzeOverall(string $startupName, array $sections): array
    {
        $sectionTexts = [];

        foreach ($sections as $section) {
            $label = $section['label'] ?? $section['section'] ?? 'Unknown';
            $content = $section['content'] ?? [];

            if (empty($content)) {
                $sectionTexts[] = "## {$label}\n(not filled in)";
                continue;
            }

            $fields = collect($content)
                ->filter(fn ($v) => !is_null($v) && $v !== '')
                ->map(fn ($v, $k) => "- {$k}: {$v}")
                ->implode("\n");

            $sectionTexts[] = "## {$label}\n{$fields}";
        }

        $allSections = implode("\n\n", $sectionTexts);

        $prompt = <<<PROMPT
Analyze this complete SaaS startup discovery for "{$startupName}".

{$allSections}

Evaluate the overall idea viability considering ALL sections together. Look for:
- Coherence: Do the sections tell a consistent story?
- Completeness: Are critical sections missing data?
- Market fit: Does the problem-audience-solution triangle hold up?
- Competitive position: Is there a real differentiator?
- Business viability: Can this actually make money?

Provide your analysis as JSON.
PROMPT;

        $response = $this->askJson($prompt);

        return $response->structured ?? [];
    }
}
