<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'name' => 'Real Estate SaaS API',
        'status' => 'ok',
    ]);
});
