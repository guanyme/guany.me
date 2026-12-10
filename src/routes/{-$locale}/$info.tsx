import { createFileRoute, notFound } from '@tanstack/react-router'
import { MarkdownView } from '#/components/markdown/markdown-view'
import { isInformationPageSlug } from '#/lib/information-pages'
import { siteHead } from '#/lib/site'
import { getDocumentForRoute } from '#/server/docs.functions'

export const Route = createFileRoute('/{-$locale}/$info')({
  params: {
    parse: ({ info }) => {
      if (isInformationPageSlug(info)) {
        return { info }
      }
      return false
    },
  },
  loader: async ({ context: { locale }, params: { info } }) => {
    if (!info) throw notFound()
    const content = await getDocumentForRoute({ data: { locale, slug: info, collection: 'pages' } })
    return { content, locale }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    return siteHead({
      locale: loaderData.locale,
      pathname: '/' + loaderData.content.slug,
      title: loaderData.content.title,
    })
  },
  component: InformationPage,
})

function InformationPage() {
  const { content, locale } = Route.useLoaderData()
  return (
    <article className="mx-auto w-full max-w-3xl px-5 pt-9 pb-14 sm:px-6 sm:pt-14 sm:pb-20">
      <MarkdownView trusted locale={locale} className="site-information-prose">
        {content.markdown}
      </MarkdownView>
    </article>
  )
}
