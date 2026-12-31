<?php

// Copy into routes/api.php in a Laravel app with API routing enabled.
use Illuminate\Support\Facades\Route;

Route::get('/products', function () {
    return response()->json([
        ['id' => 1, 'name' => 'Laptop', 'price' => 900],
    ]);
});
