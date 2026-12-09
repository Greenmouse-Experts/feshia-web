import { Link, createFileRoute } from '@tanstack/react-router'
import { usePublicBlogs } from '@/api/publicApi'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'

export const Route = createFileRoute('/_public/blogs/')({
  component: BlogsPage,
})

function BlogsPage() {
  const { data: blogs, isLoading, isError, error, refetch } = usePublicBlogs()

  if (isLoading) return <PageLoader label="Loading articles..." />

  return (
    <>
      <PublicPageBanner
        eyebrow="Editorial & Student Voices"
        title="Educational Blogs & Student Stories"
        description="Insights from FESHIA advisors and approved experiences shared by registered students."
        breadcrumbLabel="Blogs"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {isError ? (
          <ErrorState
            title="Unable to load articles"
            error={error}
            onRetry={() => refetch()}
          />
        ) : (blogs ?? []).length === 0 ? (
          <EmptyState
            title="No articles published yet"
            description="Check back soon for editorial guides and student stories."
          />
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {(blogs ?? []).map((post) => (
              <Link
                key={post.id}
                to="/blogs/$slug"
                params={{ slug: post.slug }}
                className="group"
              >
                <Card className="h-full overflow-hidden transition-all group-hover:border-[#ED268F]/40 group-hover:shadow-md">
                  <div className="aspect-[16/9] bg-zinc-200 overflow-hidden">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <CardContent className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="secondary">{post.category}</Badge>
                      <Badge variant={post.authorType === 'STUDENT' ? 'accent' : 'outline'}>
                        {post.authorType === 'STUDENT' ? 'Student Story' : 'Editorial'}
                      </Badge>
                    </div>
                    <h3 className="font-bold text-foreground group-hover:text-accent">
                      {post.title}
                    </h3>
                    <p className="text-sm text-muted-foreground line-clamp-2">{post.excerpt}</p>
                    <p className="pt-1 text-xs text-muted-foreground">
                      By {post.authorName} • {formatDate(post.publishedAt)}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
