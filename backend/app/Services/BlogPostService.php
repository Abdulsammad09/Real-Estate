<?php

namespace App\Services;

use App\Models\BlogPost;
use App\Models\Tenant;
use App\Support\HtmlSanitizer;
use App\Support\Slug;
use App\Support\TenantCache;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Collection;

class BlogPostService
{
    public function __construct(
        private TenantContext $tenantContext,
        private PublicSiteService $site,
    ) {}

    public function listForPanel(): Collection
    {
        return BlogPost::query()
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get();
    }

    public function create(array $data): BlogPost
    {
        $post = new BlogPost($this->normalized($data));
        $post->tenant_id = $this->tenantId();
        $post->save();

        TenantCache::bump($post->tenant_id);

        return $post;
    }

    public function update(BlogPost $post, array $data): BlogPost
    {
        $post->fill($this->normalized($data, $post));
        $post->save();

        TenantCache::bump($post->tenant_id);

        return $post->fresh();
    }

    public function delete(BlogPost $post): void
    {
        $tenantId = $post->tenant_id;
        $post->delete();
        TenantCache::bump($tenantId);
    }

    public function publicIndex(): Collection
    {
        $this->site->assertListingsVisible();

        return BlogPost::query()
            ->where('is_published', true)
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get();
    }

    public function publicShow(string $slug): BlogPost
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        if ($tenant->status === Tenant::STATUS_PENDING) {
            abort(404, 'Coming soon');
        }

        $post = BlogPost::query()
            ->where('slug', Slug::make($slug))
            ->where('is_published', true)
            ->first();

        abort_if($post === null, 404, 'Post not found');

        return $post;
    }

    /**
     * @return list<array{slug: string, updated_at: mixed}>
     */
    public function sitemapPosts(): array
    {
        return BlogPost::query()
            ->where('is_published', true)
            ->orderBy('slug')
            ->get(['slug', 'updated_at', 'published_at'])
            ->map(fn (BlogPost $post) => [
                'slug' => $post->slug,
                'updated_at' => $post->updated_at ?? $post->published_at,
            ])
            ->all();
    }

    private function normalized(array $data, ?BlogPost $existing = null): array
    {
        $published = array_key_exists('is_published', $data)
            ? (bool) $data['is_published']
            : (bool) ($existing?->is_published ?? false);

        $publishedAt = $existing?->published_at;
        if ($published && $publishedAt === null) {
            $publishedAt = now();
        }
        if (! $published) {
            $publishedAt = null;
        }

        return [
            'title' => $data['title'] ?? $existing?->title,
            'slug' => $data['slug'] ?? $existing?->slug,
            'excerpt' => array_key_exists('excerpt', $data) ? $data['excerpt'] : $existing?->excerpt,
            'content' => array_key_exists('content', $data)
                ? HtmlSanitizer::clean($data['content'])
                : $existing?->content,
            'is_published' => $published,
            'published_at' => $publishedAt,
            'meta_title' => array_key_exists('meta_title', $data) ? $data['meta_title'] : $existing?->meta_title,
            'meta_description' => array_key_exists('meta_description', $data) ? $data['meta_description'] : $existing?->meta_description,
        ];
    }

    private function tenantId(): int
    {
        $id = $this->tenantContext->id();
        abort_if($id === null, 404, 'Website not found');

        return $id;
    }
}
