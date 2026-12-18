<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PropertyController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Property::query()
            ->withoutTenant()
            ->with(['propertyType', 'city', 'area', 'agent', 'tenant'])
            ->when($request->filled('tenant_id'), fn ($builder) => $builder->where('tenant_id', $request->integer('tenant_id')))
            ->when($request->filled('status'), fn ($builder) => $builder->where('status', $request->string('status')))
            ->when($request->filled('search'), function ($builder) use ($request) {
                $search = $request->string('search')->toString();
                $builder->where(function ($inner) use ($search) {
                    $inner->where('title', 'like', '%'.$search.'%')
                        ->orWhere('reference_code', 'like', '%'.$search.'%');
                });
            })
            ->latest('id');

        return PropertyResource::collection($query->paginate(20));
    }

    public function show(int $property): PropertyResource
    {
        $record = Property::query()
            ->withoutTenant()
            ->with(['propertyType', 'city', 'area', 'agent', 'amenities', 'images', 'tenant'])
            ->findOrFail($property);

        return new PropertyResource($record);
    }
}
