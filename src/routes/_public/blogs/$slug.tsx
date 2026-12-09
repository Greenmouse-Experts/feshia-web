import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { usePublicBlog } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'

export const Route = createFileRoute('/_public/blogs/$slug')({
  component: BlogDetailPage,
})

function BlogDetailPage() {
  const { slug } = Route.useParams()
  const { data: post, isLoading, isError, error, refetch } = usePublicBlog(slug)

  if (isLoading) return <PageLoader label="Loading article..." />
  if (isError || !post) {
    return (
      <>
        <div className="h-20 bg-[#141419]" />
        <div className="mx-auto max-w-3xl px-4 py-16">
          <ErrorState
            title="Unable to load article"
            error={error}
            onRetry={() => refetch()}
            backTo="/blogs"
            backLabel="Back to Blogs"
          />
        </div>
      </>
    )
  }

  return (
    <>
      <div className="h-20 bg-[#141419]" />
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <Link
        to="/blogs"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Blogs
      </Link>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{post.category}</Badge>
          <Badge variant={post.authorType === 'STUDENT' ? 'accent' : 'outline'}>
            {post.authorType === 'STUDENT' ? 'Student Story' : 'FESHIA Editorial'}
          </Badge>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">{post.title}</h1>
        <p className="text-sm text-muted-foreground">
          By {post.authorName} • Published {formatDate(post.publishedAt)}
        </p>
      </div>

      <div className="aspect-[16/9] overflow-hidden rounded-2xl bg-slate-200">
        <img src={post.coverImage} alt={post.title} className="h-full w-full object-cover" />
      </div>

      <div className="prose prose-slate max-w-none space-y-4 text-base leading-relaxed text-foreground">
        <p className="font-medium text-muted-foreground">{post.excerpt}</p>
        <p>{post.content}</p>
      </div>
      </article>
    </>
  )
}
