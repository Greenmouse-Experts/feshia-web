import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Search } from 'lucide-react'
import { z } from 'zod'
import { usePublicBlogsPage } from '@/api/publicApi'
import { Pagination } from '@/components/data-display/Pagination'
import { EmptyState } from '@/components/layout/EmptyState'
import { ErrorState } from '@/components/layout/ErrorState'
import { PublicPageBanner } from '@/components/layout/PublicPageBanner'
import { PageLoader } from '@/components/layout/PageLoader'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/utils'

const searchSchema = z.object({
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).optional().catch(1),
})

export const Route = createFileRoute('/_public/blogs/')({
  validateSearch: (search) => searchSchema.parse(search),
  component: BlogsPage,
})

function BlogsPage() {
  const { search = '', page = 1 } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })
  const { data, isLoading, isError, error, refetch } = usePublicBlogsPage({
    search,
    page,
    limit: 12,
  })

  if (isLoading) return <PageLoader label="Loading articles..." />

  const blogs = data?.items ?? []

  return (
    <>
      <PublicPageBanner
        eyebrow="Editorial & Student Voices"
        title="Educational Blogs & Student Stories"
        description="Insights from FESHIA advisors and approved experiences shared by registered students."
        breadcrumbLabel="Blogs"
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) =>
              navigate({
                search: (prev) => ({
                  ...prev,
                  search: e.target.value,
                  page: 1,
                }),
              })
            }
            placeholder="Search articles by title or topic..."
            className="pl-9"
          />
        </div>

        {isError ? (
          <ErrorState
            title="Unable to load articles"
            error={error}
            onRetry={() => refetch()}
          />
        ) : blogs.length === 0 ? (
          <EmptyState
            title="No articles published yet"
            description={
              search.trim()
                ? 'Try clearing your search query to see all published articles.'
                : 'Check back soon for editorial guides and student stories.'
            }
          />
        ) : (
          <>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {blogs.map((post) => (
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
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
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
            <Pagination meta={data?.meta} />
          </>
        )}
      </div>
    </>
  )
}
