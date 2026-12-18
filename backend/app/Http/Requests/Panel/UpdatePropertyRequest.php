<?php

namespace App\Http\Requests\Panel;

use Illuminate\Validation\Rule;

class UpdatePropertyRequest extends StorePropertyRequest
{
    public function rules(): array
    {
        $rules = parent::rules();
        $rules['title'] = ['sometimes', 'required', 'string', 'max:180'];
        $rules['purpose'] = ['sometimes', 'required', Rule::in(['sale', 'rent'])];
        $rules['property_type_id'] = ['sometimes', 'required', 'exists:property_types,id'];
        unset($rules['status']);

        return $rules;
    }
}
