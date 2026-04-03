<?php

namespace App\Providers;

use App\Contract\Auth\UserAuthContract;
use App\Contract\AuthContract;
use App\Contract\BaseContract;
use App\Contract\Billing\BillingContract;
use App\Contract\Client\ClientContract;
use App\Contract\Contract\ContractContract;
use App\Contract\Expense\ExpenseContract;
use App\Contract\Invoice\InvoiceContract;
use App\Contract\Lead\LeadContract;
use App\Contract\Milestone\MilestoneContract;
use App\Contract\Project\ProjectContract;
use App\Contract\Proposal\ProposalContract;
use App\Contract\ProposalTemplate\ProposalTemplateContract;
use App\Contract\SaasStartup\SaasStartupContract;
use App\Contract\Service\ServiceContract;
use App\Contract\Setting\PermissionContract;
use App\Contract\Setting\RoleContract;
use App\Contract\Setting\SettingContract;
use App\Contract\Task\TaskContract;
use App\Contract\Team\TeamContract;
use App\Contract\TimeEntry\TimeEntryContract;
use App\Service\Auth\UserAuthService;
use App\Service\AuthService;
use App\Service\BaseService;
use App\Service\Billing\BillingService;
use App\Service\Client\ClientService;
use App\Service\Contract\ContractService;
use App\Service\Expense\ExpenseService;
use App\Service\Invoice\InvoiceService;
use App\Service\Lead\LeadService;
use App\Service\Milestone\MilestoneService;
use App\Service\Project\ProjectService;
use App\Service\Proposal\ProposalService;
use App\Service\ProposalTemplate\ProposalTemplateService;
use App\Service\SaasStartup\SaasStartupService;
use App\Service\Service\ServiceService;
use App\Service\Setting\PermissionService;
use App\Service\Setting\RoleService;
use App\Service\Setting\SettingService;
use App\Service\Task\TaskService;
use App\Service\Team\TeamService;
use App\Service\TimeEntry\TimeEntryService;
use Illuminate\Support\ServiceProvider;

class ContractProvider extends ServiceProvider
{
    public array $bindings = [
        // Base
        BaseContract::class => BaseService::class,
        AuthContract::class => AuthService::class,
        UserAuthContract::class => UserAuthService::class,

        // Billing
        BillingContract::class => BillingService::class,

        // Client
        ClientContract::class => ClientService::class,

        // Contract
        ContractContract::class => ContractService::class,

        // Expense
        ExpenseContract::class => ExpenseService::class,

        // Invoice
        InvoiceContract::class => InvoiceService::class,

        // Lead
        LeadContract::class => LeadService::class,

        // Milestone
        MilestoneContract::class => MilestoneService::class,

        // Project
        ProjectContract::class => ProjectService::class,

        // Proposal
        ProposalContract::class => ProposalService::class,

        // Proposal Template
        ProposalTemplateContract::class => ProposalTemplateService::class,

        // SaaS Startup
        SaasStartupContract::class => SaasStartupService::class,

        // Service
        ServiceContract::class => ServiceService::class,

        // Setting
        SettingContract::class => SettingService::class,
        RoleContract::class => RoleService::class,
        PermissionContract::class => PermissionService::class,

        // Task
        TaskContract::class => TaskService::class,

        // Team
        TeamContract::class => TeamService::class,

        // Time Entry
        TimeEntryContract::class => TimeEntryService::class,
    ];

    public function register(): void
    {
        foreach ($this->bindings as $contract => $service) {
            $this->app->bind($contract, $service);
        }
    }

    public function boot(): void {}
}
