<?php

namespace App\Mail;

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AgentInviteMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User $agent,
        public Tenant $tenant,
        public string $plainToken,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'You are invited to join '.$this->tenant->name,
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->body(),
        );
    }

    public function acceptUrl(): string
    {
        $host = $this->tenant->custom_domain ?: $this->tenant->subdomain.'.'.config('saas.base_domain');
        $scheme = parse_url((string) config('app.url'), PHP_URL_SCHEME) ?: 'http';
        $port = config('saas.frontend_port');
        $origin = $scheme.'://'.$host.($port ? ':'.$port : '');

        return $origin.'/panel/accept-invite?'.http_build_query([
            'email' => $this->agent->email,
            'token' => $this->plainToken,
            'subdomain' => $this->tenant->subdomain,
        ]);
    }

    private function body(): string
    {
        $url = e($this->acceptUrl());
        $name = e($this->agent->name);
        $agency = e($this->tenant->name);

        return <<<HTML
<p>Hello {$name},</p>
<p>You have been invited to join {$agency} as an agent.</p>
<p><a href="{$url}">Set your password</a></p>
<p>This invitation expires in 7 days.</p>
HTML;
    }
}
