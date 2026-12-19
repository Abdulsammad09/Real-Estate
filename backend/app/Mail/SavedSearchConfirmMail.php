<?php

namespace App\Mail;

use App\Models\SavedSearch;
use App\Models\Tenant;
use App\Support\CanonicalUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SavedSearchConfirmMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Tenant $tenant,
        public SavedSearch $search,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Saved search alerts for '.$this->tenant->name,
        );
    }

    public function content(): Content
    {
        return new Content(
            htmlString: $this->body(),
        );
    }

    private function body(): string
    {
        $agency = e($this->tenant->name);
        $email = e($this->search->email);
        $unsubscribe = e(app(CanonicalUrl::class)->absolute(
            $this->tenant,
            '/saved-search/unsubscribe?token='.$this->search->unsubscribe_token,
        ));

        return <<<HTML
<p>Hello,</p>
<p>{$email} is saved on {$agency}. We will email you when a matching listing is published.</p>
<p><a href="{$unsubscribe}">Unsubscribe from this saved search</a></p>
HTML;
    }
}
