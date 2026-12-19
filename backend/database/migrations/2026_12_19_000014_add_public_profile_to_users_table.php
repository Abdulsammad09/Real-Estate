<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('slug', 120)->nullable()->after('name');
            $table->string('whatsapp', 32)->nullable()->after('phone');
            $table->string('city', 80)->nullable()->after('whatsapp');
            $table->text('bio')->nullable()->after('city');
            $table->unsignedSmallInteger('years_experience')->nullable()->after('bio');
            $table->unique(['tenant_id', 'slug']);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['tenant_id', 'slug']);
            $table->dropColumn(['slug', 'whatsapp', 'city', 'bio', 'years_experience']);
        });
    }
};
