<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->decimal('plot_length', 8, 2)->nullable()->after('floor_number');
            $table->decimal('plot_width', 8, 2)->nullable()->after('plot_length');
            $table->boolean('is_corner_plot')->nullable()->after('plot_width');
            $table->boolean('has_boundary_wall')->nullable()->after('is_corner_plot');
        });
    }

    public function down(): void
    {
        Schema::table('properties', function (Blueprint $table) {
            $table->dropColumn(['plot_length', 'plot_width', 'is_corner_plot', 'has_boundary_wall']);
        });
    }
};
