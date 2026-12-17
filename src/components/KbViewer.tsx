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
    <div className="max-w-4xl mx-auto">
      <h2 className="text-lg font-bold mb-4">Knowledge Base</h2>

      {/* Search */}
      <div className="flex gap-2 mb-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSearch()}
          placeholder="Search articles..."
          className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-400"
        />
        <button onClick={handleSearch} className="px-4 py-2 bg-brand-500 text-white text-sm rounded-lg hover:bg-brand-600">
          Search
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Categories */}
        <div className="space-y-2">
          <h3 className="text-xs uppercase font-semibold text-gray-500">Categories</h3>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                selectedCat?.id === cat.id
                  ? "bg-brand-50 text-brand-700 border border-brand-200"
                  : "hover:bg-gray-50 border border-transparent"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Article list */}
        <div className="space-y-2">
          <h3 className="text-xs uppercase font-semibold text-gray-500">
            {selectedCat ? selectedCat.name : search ? "Search Results" : "All Articles"}
          </h3>
          {loading && <p className="text-sm text-gray-400">Loading...</p>}
          {articles.map((a) => (
            <button
              key={a.id}
              onClick={() => setSelectedArticle(a)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm ${
                selectedArticle?.id === a.id
                  ? "bg-brand-50 text-brand-700 border border-brand-200"
                  : "hover:bg-gray-50 border border-transparent"
              }`}
            >
              <span className="font-medium">{a.title}</span>
              {a.tags && <span className="block text-[10px] text-gray-400 mt-0.5">{a.tags}</span>}
            </button>
          ))}
          {!loading && articles.length === 0 && selectedCat && (
            <p className="text-sm text-gray-400">No articles in this category.</p>
          )}
        </div>

        {/* Article body */}
        <div className="lg:col-span-1">
          {selectedArticle ? (
            <div className="bg-white border border-gray-200 rounded-lg p-4">
              <h3 className="font-bold text-sm mb-2">{selectedArticle.title}</h3>
              <div className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                {selectedArticle.body}
              </div>
              {selectedArticle.tags && (
                <div className="mt-3 text-[10px] text-gray-400">Tags: {selectedArticle.tags}</div>
              )}
            </div>
          ) : (
            <div className="text-sm text-gray-400 italic">Select an article to view its content.</div>
          )}
        </div>
      </div>
    </div>
  )
}