<?php

namespace App\Mail;

use App\Models\Property;
use App\Models\SavedSearch;
use App\Models\Tenant;
use App\Support\CanonicalUrl;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SavedSearchMatchMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Tenant $tenant,
        public Property $property,
        public SavedSearch $search,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'New listing on '.$this->tenant->name.': '.$this->property->title,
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
        $title = e($this->property->title);
        $price = $this->property->price === null ? 'Price on request' : 'PKR '.number_format((int) $this->property->price);
        $listing = e(app(CanonicalUrl::class)->absolute($this->tenant, '/property/'.$this->property->slug));
        $unsubscribe = e(app(CanonicalUrl::class)->absolute(
            $this->tenant,
            '/saved-search/unsubscribe?token='.$this->search->unsubscribe_token,
        ));

        return <<<HTML
<p>Hello,</p>
<p>A new listing on {$agency} matches your saved search.</p>
<p>{$title}<br>{$price}</p>
<p><a href="{$listing}">View the listing</a></p>
<p><a href="{$unsubscribe}">Unsubscribe from this saved search</a></p>
HTML;
    }
}
