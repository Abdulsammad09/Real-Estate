<?php

namespace App\Services;

use App\Mail\NewLeadMail;
use App\Models\Lead;
use App\Models\LeadNote;
use App\Models\Property;
use App\Models\Tenant;
use App\Models\TrackEvent;
use App\Models\User;
use App\Support\PakistaniPhone;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\StreamedResponse;

class LeadService
{
    public function __construct(
        private TenantContext $tenantContext,
        private AgencyNoticeService $notices,
    ) {}

    public function relations(): array
    {
        return ['property', 'agent'];
    }

    public function detailRelations(): array
    {
        return ['property', 'agent', 'notes.user'];
    }

    public function submitInquiry(Request $request, array $data): ?Lead
    {
        $tenant = $this->activeTenant();
        $this->assertInquiryRateLimit($request);

        if (filled($data['website'] ?? null)) {
            RateLimiter::hit($this->inquiryKey($request), 600);

            return null;
        }

        $property = $this->inquiryProperty($data['property_id'] ?? null);
        $phone = PakistaniPhone::normalize($data['phone'], 'phone');

        $lead = new Lead([
            'property_id' => $property?->id,
            'agent_id' => $this->assigneeId($tenant, $property),
            'name' => $data['name'],
            'phone' => $phone,
            'email' => $data['email'] ?? null,
            'message' => $data['message'] ?? null,
            'source' => $data['source'] ?? Lead::SOURCE_INQUIRY_FORM,
            'status' => Lead::STATUS_NEW,
            'ip' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);
        $lead->tenant_id = $tenant->id;
        $lead->save();

        RateLimiter::hit($this->inquiryKey($request), 600);

        $lead = $lead->fresh($this->relations());
        $this->notifyOwnerOfNewLead($tenant, $lead);
        $this->notices->lead($tenant, $lead->name, $lead->phone);

        return $lead;
    }

    public function trackClick(Request $request, array $data): TrackEvent
    {
        $tenant = $this->activeTenant();
        $property = $this->trackableProperty($data['property_id'] ?? null);

        $event = new TrackEvent([
            'property_id' => $property?->id,
            'type' => $data['type'],
            'ip' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);
        $event->tenant_id = $tenant->id;
        $event->save();

        return $event;
    }

    public function queryFor(User $user, Request $request): Builder
    {
        return Lead::query()
            ->with($this->relations())
            ->when($user->isAgent(), fn (Builder $builder) => $builder->where('agent_id', $user->id))
            ->when($request->filled('status'), fn (Builder $builder) => $builder->where('status', $request->string('status')))
            ->when($request->filled('source'), fn (Builder $builder) => $builder->where('source', $request->string('source')))
            ->when($request->filled('agent_id') && $user->isAgencyOwner(), fn (Builder $builder) => $builder->where('agent_id', $request->integer('agent_id')))
            ->when($request->filled('from'), fn (Builder $builder) => $builder->whereDate('created_at', '>=', $request->date('from')))
            ->when($request->filled('to'), fn (Builder $builder) => $builder->whereDate('created_at', '<=', $request->date('to')))
            ->when($request->filled('search'), function (Builder $builder) use ($request) {
                $search = $request->string('search')->toString();
                $builder->where(function (Builder $inner) use ($search) {
                    $inner->where('name', 'like', '%'.$search.'%')
                        ->orWhere('phone', 'like', '%'.$search.'%')
                        ->orWhere('email', 'like', '%'.$search.'%');
                });
            })
            ->latest('id');
    }

    public function trackCounts(User $user): array
    {
        $query = TrackEvent::query()
            ->when($user->isAgent(), function (Builder $builder) use ($user) {
                $builder->whereHas('property', fn (Builder $property) => $property->where('agent_id', $user->id));
            });

        return [
            'whatsapp_click' => (clone $query)->where('type', TrackEvent::TYPE_WHATSAPP_CLICK)->count(),
            'call_click' => (clone $query)->where('type', TrackEvent::TYPE_CALL_CLICK)->count(),
        ];
    }

    public function updateStatus(Lead $lead, string $status): Lead
    {
        $lead->update(['status' => $status]);

        return $lead->fresh($this->detailRelations());
    }

    public function assign(Lead $lead, int $agentId): Lead
    {
        $lead->update(['agent_id' => $agentId]);

        return $lead->fresh($this->detailRelations());
    }

    public function addNote(Lead $lead, User $user, string $note): LeadNote
    {
        $record = new LeadNote([
            'lead_id' => $lead->id,
            'user_id' => $user->id,
            'note' => $note,
        ]);
        $record->tenant_id = $lead->tenant_id;
        $record->save();

        return $record->fresh(['user']);
    }

    public function export(User $user, Request $request): StreamedResponse
    {
        $rows = $this->queryFor($user, $request)->get();

        return response()->streamDownload(function () use ($rows) {
            $handle = fopen('php://output', 'w');
            fputcsv($handle, ['ID', 'Name', 'Phone', 'Email', 'Source', 'Status', 'Property', 'Agent', 'Message', 'Created at']);

            foreach ($rows as $lead) {
                fputcsv($handle, [
                    $lead->id,
                    $lead->name,
                    $lead->phone,
                    $lead->email,
                    $lead->source,
                    $lead->status,
                    $lead->property?->reference_code,
                    $lead->agent?->name,
                    $lead->message,
                    optional($lead->created_at)?->toDateTimeString(),
                ]);
            }

            fclose($handle);
        }, 'leads.csv', [
            'Content-Type' => 'text/csv',
        ]);
    }

    private function activeTenant(): Tenant
    {
        $tenant = $this->tenantContext->get();

        if (! $tenant || $tenant->status !== Tenant::STATUS_ACTIVE) {
            throw ValidationException::withMessages([
                'tenant' => ['This website is not accepting inquiries yet.'],
            ]);
        }

        return $tenant;
    }

    private function inquiryProperty(mixed $propertyId): ?Property
    {
        if ($propertyId === null || $propertyId === '') {
            return null;
        }

        $property = Property::query()->find($propertyId);

        if (! $property) {
            throw ValidationException::withMessages([
                'property_id' => ['The selected property was not found.'],
            ]);
        }

        if ($property->status !== Property::STATUS_PUBLISHED) {
            throw ValidationException::withMessages([
                'property_id' => ['Inquiry is not available for this listing.'],
            ]);
        }

        return $property;
    }

    private function trackableProperty(mixed $propertyId): ?Property
    {
        if ($propertyId === null || $propertyId === '') {
            return null;
        }

        $property = Property::query()->find($propertyId);

        if (! $property) {
            throw ValidationException::withMessages([
                'property_id' => ['The selected property was not found.'],
            ]);
        }

        if (! in_array($property->status, [
            Property::STATUS_PUBLISHED,
            Property::STATUS_SOLD,
            Property::STATUS_RENTED,
        ], true)) {
            throw ValidationException::withMessages([
                'property_id' => ['This listing is not available.'],
            ]);
        }

        return $property;
    }

    private function assigneeId(Tenant $tenant, ?Property $property): ?int
    {
        if ($property?->agent_id) {
            return (int) $property->agent_id;
        }

        $owner = User::query()
            ->where('tenant_id', $tenant->id)
            ->where('role', User::ROLE_AGENCY_OWNER)
            ->where('status', User::STATUS_ACTIVE)
            ->orderBy('id')
            ->first();

        return $owner?->id;
    }

    private function assertInquiryRateLimit(Request $request): void
    {
        if (! RateLimiter::tooManyAttempts($this->inquiryKey($request), 3)) {
            return;
        }

        throw ValidationException::withMessages([
            'phone' => ['Too many inquiry attempts. Please try again later.'],
        ])->status(429);
    }

    private function inquiryKey(Request $request): string
    {
        return 'site-leads:'.$request->ip();
    }

    private function notifyOwnerOfNewLead(Tenant $tenant, Lead $lead): void
    {
        $owner = User::query()
            ->where('tenant_id', $tenant->id)
            ->where('role', User::ROLE_AGENCY_OWNER)
            ->where('status', User::STATUS_ACTIVE)
            ->orderBy('id')
            ->first();

        if (! $owner?->email) {
            return;
        }

        Mail::to($owner->email)->send(new NewLeadMail($lead, $tenant, $owner));
    }
}
