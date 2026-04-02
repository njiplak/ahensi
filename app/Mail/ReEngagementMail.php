<?php

namespace App\Mail;

use App\Models\Client;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ReEngagementMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Client $client, public int $inactiveDays) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "We miss working with you, {$this->client->name}!",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.re-engagement',
            with: [
                'client' => $this->client,
                'inactiveDays' => $this->inactiveDays,
                'portalUrl' => $this->client->portal_token ? url('/portal/' . $this->client->portal_token) : null,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
