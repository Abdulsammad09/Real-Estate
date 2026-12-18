<?php

namespace App\Mail;

use App\Models\Tenant;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AgencyWelcomeMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Tenant $tenant,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Welcome to '.$this->tenant->name,
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->body(),
        );
    }

    public function websiteUrl(): string
    {
        $host = $this->tenant->custom_domain ?: $this->tenant->subdomain.'.'.config('saas.base_domain');
        $scheme = parse_url((string) config('app.url'), PHP_URL_SCHEME) ?: 'http';
        $port = config('saas.frontend_port');

        return $scheme.'://'.$host.($port ? ':'.$port : '');
    }

    private function body(): string
    {
        $agency = e($this->tenant->name);
        $url = e($this->websiteUrl());

        return <<<HTML
<p>Hello,</p>
<p>Welcome. Your agency {$agency} has been created.</p>
<p>Your website address is <a href="{$url}">{$url}</a>.</p>
<p>You can sign in to the agency panel once your account is ready.</p>
HTML;
    }
}
