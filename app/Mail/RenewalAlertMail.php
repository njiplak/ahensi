<?php

namespace App\Mail;

use App\Models\Project;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RenewalAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Project $project, public int $daysRemaining)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Contract Renewal: {$this->project->name} — {$this->daysRemaining} days remaining",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.renewal-alert',
            with: [
                'project' => $this->project,
                'daysRemaining' => $this->daysRemaining,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
