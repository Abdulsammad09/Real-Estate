<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\DuplicateListingCheckRequest;
use App\Http\Requests\Panel\StorePropertyRequest;
use App\Http\Requests\Panel\UpdatePropertyRequest;
use App\Http\Requests\Panel\UpdatePropertyStatusRequest;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Models\User;
use App\Services\PropertyService;
use App\Support\TenantContext;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PropertyController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private PropertyService $properties) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', Property::class);

        $query = Property::query()
            ->with($this->properties->relations())
            ->when($request->user()->isAgent(), fn ($builder) => $builder->where('agent_id', $request->user()->id))
            ->when($request->filled('status'), fn ($builder) => $builder->where('status', $request->string('status')))
            ->when($request->filled('purpose'), fn ($builder) => $builder->where('purpose', $request->string('purpose')))
            ->when($request->filled('property_type_id'), fn ($builder) => $builder->where('property_type_id', $request->integer('property_type_id')))
            ->when($request->filled('city_id'), fn ($builder) => $builder->where('city_id', $request->integer('city_id')))
            ->when($request->filled('agent_id') && $request->user()->isAgencyOwner(), fn ($builder) => $builder->where('agent_id', $request->integer('agent_id')))
            ->when($request->filled('search'), function ($builder) use ($request) {
                $search = $request->string('search')->toString();
                $builder->where(function ($inner) use ($search) {
                    $inner->where('title', 'like', '%'.$search.'%')
                        ->orWhere('reference_code', 'like', '%'.$search.'%');
                });
            })
            ->latest('id');

        return PropertyResource::collection($query->paginate($request->integer('per_page', 15)));
    }

    public function store(StorePropertyRequest $request): JsonResponse
    {
        $this->authorize('create', Property::class);
        $property = $this->properties->create($request->user(), $request->validated());

        return (new PropertyResource($property))->response()->setStatusCode(201);
    }

    public function show(Request $request, Property $property): PropertyResource
    {
        $this->authorize('view', $property);

        return new PropertyResource($property->load($this->properties->relations()));
    }

    public function update(UpdatePropertyRequest $request, Property $property): PropertyResource
    {
        $this->authorize('update', $property);

        return new PropertyResource(
            $this->properties->update($property, $request->user(), $request->validated())
        );
    }

    public function destroy(Property $property): JsonResponse
    {
        $this->authorize('delete', $property);
        $this->properties->delete($property);

        return response()->json(['message' => 'Property deleted.']);
    }

    public function updateStatus(UpdatePropertyStatusRequest $request, Property $property): PropertyResource
    {
        $this->authorize('update', $property);

        return new PropertyResource(
            $this->properties->changeStatus($property, $request->validated('status'), $request->safe()->only(['commission_amount', 'commission_note']))
        );
    }

    public function toggleFeatured(Property $property): PropertyResource
    {
        $this->authorize('update', $property);

        return new PropertyResource($this->properties->toggleFeatured($property));
    }

    public function duplicate(Request $request, Property $property): JsonResponse
    {
        $this->authorize('view', $property);
        $this->authorize('create', Property::class);

        return (new PropertyResource($this->properties->duplicate($property, $request->user())))
            ->response()
            ->setStatusCode(201);
    }

    public function duplicateCheck(DuplicateListingCheckRequest $request): JsonResponse
    {
        $this->authorize('viewAny', Property::class);
        $data = $request->validated();

        return response()->json([
            'data' => $this->properties->duplicates($data, isset($data['ignore_id']) ? (int) $data['ignore_id'] : null),
        ]);
    }

    public function agents(Request $request): JsonResponse
    {
        $this->authorize('viewAny', User::class);

        $agents = User::query()
            ->where('tenant_id', app(TenantContext::class)->id())
            ->whereIn('role', [User::ROLE_AGENCY_OWNER, User::ROLE_AGENT])
            ->where('status', User::STATUS_ACTIVE)
            ->orderBy('name')
            ->get(['id', 'name', 'role']);

        return response()->json(['data' => $agents]);
    }
}
