import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { usePublicBlog } from '@/api/publicApi'
import { ErrorState } from '@/components/layout/ErrorState'
import { PageLoader } from '@/components/layout/PageLoader'
import { Badge } from '@/components/ui/badge'
import { RichTextContent } from '@/components/data-display/RichTextContent'
import { BlogShareLinks } from '@/components/data-display/BlogShareLinks'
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

  const galleryImages = Array.from(
    new Set((post.images ?? []).map((url) => url.trim()).filter(Boolean)),
  ).filter((url) => url !== post.coverImage)

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/blogs/${slug}`
      : `/blogs/${slug}`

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
        <img src={post.coverImage} alt={post.title} className="h-full w-full object-contain" />
      </div>

      <BlogShareLinks title={post.title} url={shareUrl} />

      <div className="space-y-4 text-base leading-relaxed text-foreground">
        <p className="font-medium text-muted-foreground">{post.excerpt}</p>
        <RichTextContent content={post.content} />
      </div>

      {galleryImages.length > 0 && (
        <section
          aria-labelledby="blog-gallery-heading"
          className="space-y-3 border-t border-border pt-6"
        >
          <h2 id="blog-gallery-heading" className="text-lg font-semibold tracking-tight">
            Gallery
          </h2>
          <div
            className={
              galleryImages.length === 1
                ? 'grid grid-cols-1 gap-4'
                : 'grid grid-cols-1 gap-4 sm:grid-cols-2'
            }
          >
            {galleryImages.map((imgUrl, idx) => (
              <a
                key={imgUrl}
                href={imgUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`View ${post.title} gallery image ${idx + 1} in new tab`}
                className="group block aspect-[16/10] overflow-hidden rounded-xl border border-border bg-slate-200"
              >
                <img
                  src={imgUrl}
                  alt={`${post.title} gallery image ${idx + 1}`}
                  loading="lazy"
                  className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </a>
            ))}
          </div>
        </section>
      )}
      </article>
    </>
  )
}
