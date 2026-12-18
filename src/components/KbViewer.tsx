import { useState } from "react"
import { type KbCategory, type KbArticle, listArticles } from "../lib/api"

export default function KbViewer({
  categories,
}: {
  categories: KbCategory[]
}) {
  const [selectedCat, setSelectedCat] = useState<KbCategory | null>(null)
  const [articles, setArticles] = useState<KbArticle[]>([])
  const [search, setSearch] = useState("")
  const [selectedArticle, setSelectedArticle] = useState<KbArticle | null>(null)
  const [loading, setLoading] = useState(false)

  const loadArticles = async (catId?: number, q?: string) => {
    setLoading(true)
    try {
      const data = await listArticles({ category_id: catId, q })
      setArticles(data)
    } catch {
      setArticles([])
    } finally {
      setLoading(false)
    }
  }

  const handleCategoryClick = (cat: KbCategory) => {
    setSelectedCat(cat)
    setSelectedArticle(null)
    loadArticles(cat.id)
  }

  const handleSearch = () => {
    setSelectedCat(null)
    setSelectedArticle(null)
    loadArticles(undefined, search)
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">Knowledge Base</h2>
        <p className="text-sm text-slate-500 mt-0.5">Browse help articles and troubleshooting guides.</p>
      </div>

      {/* Search */}
      <div className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search articles..."
            className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm shadow-[0_2px_10px_-6px_rgba(15,23,42,0.08)] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-300/60 focus:border-brand-400 transition-all"
          />
        </div>
        <button
          onClick={handleSearch}
          className="px-5 py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-brand-500/25 hover:shadow-brand-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
        >
          Search
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Categories */}
        <div className="bg-white/80 backdrop-blur-md border border-slate-200/80 rounded-2xl p-4 shadow-[0_8px_30px_-20px_rgba(79,70,229,0.35)] h-fit space-y-1.5">
          <h3 className="text-[11px] uppercase font-bold tracking-wider text-slate-400 px-2 pb-1.5">Categories</h3>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
                selectedCat?.id === cat.id
                  ? "bg-gradient-to-r from-brand-500 to-brand-600 text-white shadow-md shadow-brand-500/25"
                  : "text-slate-600 hover:bg-brand-50 hover:text-brand-700 border border-transparent"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Article list */}
        <div className="space-y-3">
          <h3 className="text-[11px] uppercase font-bold tracking-wider text-slate-400 px-1">
            {selectedCat ? selectedCat.name : search ? "Search Results" : "All Articles"}
          </h3>
          {loading && <p className="text-sm text-slate-400 animate-pulse px-1">Loading...</p>}
          {articles.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedArticle(a)}
              className={`w-full text-left px-4 py-3.5 rounded-2xl text-sm transition-all duration-200 border ${
                selectedArticle?.id === a.id
                  ? "bg-white border-brand-300 shadow-[0_10px_26px_-14px_rgba(79,70,229,0.45)]"
                  : "bg-white border-slate-200/80 hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-[0_10px_24px_-14px_rgba(79,70,229,0.35)]"
              }`}
            >
              <span className="font-semibold text-slate-800 flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={`shrink-0 ${selectedArticle?.id === a.id ? "text-brand-500" : "text-slate-300"}`}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
                {a.title}
              </span>
              {a.tags && <span className="block text-[10px] font-medium text-slate-400 mt-1 ml-6">{a.tags}</span>}
            </button>
          ))}
          {!loading && articles.length === 0 && selectedCat && (
            <div className="border-2 border-dashed border-slate-200 rounded-2xl py-10 text-center bg-white/50">
              <p className="text-sm text-slate-400">No articles in this category.</p>
            </div>
          )}
        </div>

        {/* Article body */}
        <div className="lg:col-span-1">
          {selectedArticle ? (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_10px_32px_-18px_rgba(79,70,229,0.4)]">
              <h3 className="font-bold text-base tracking-tight text-slate-900 mb-3 flex items-start gap-2">
                <span className="w-8 h-8 shrink-0 rounded-xl bg-brand-50 text-brand-500 flex items-center justify-center">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
                </span>
                {selectedArticle.title}
              </h3>
              <div className="text-sm text-slate-600 whitespace-pre-wrap leading-relaxed">
                {selectedArticle.body}
              </div>
              {selectedArticle.tags && (
                <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
                  {selectedArticle.tags.split(",").map((t, i) => (
                    <span key={i} className="text-[10px] font-medium text-brand-700 bg-brand-50 border border-brand-100 rounded-full px-2.5 py-1">{t.trim()}</span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="border-2 border-dashed border-slate-200 rounded-2xl py-14 px-6 text-center bg-white/50">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-50 text-brand-400 flex items-center justify-center mb-3">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></svg>
              </div>
              <p className="text-sm text-slate-400">Select an article to view its content.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}