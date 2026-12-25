import { ExternalLink, Heart, Package, Plus, Star } from "lucide-react";
import { useState } from "react";
import type { Product, RecommendationProductExplanation } from "@buywise/contracts";
import { ProductExplanation } from "../explanations";
import { formatProductPrice } from "./productDisplay";

interface ProductCardProps {
  product: Product;
  selected: boolean;
  compareDisabled: boolean;
  onCompare: (product: Product) => void;
  explanation?: RecommendationProductExplanation | null;
}

export function ProductCard({ product, selected, compareDisabled, onCompare, explanation = null }: ProductCardProps) {
  const [wishlisted, setWishlisted] = useState(() => { try { return localStorage.getItem(`wishlist-${product.id}`) === "true"; } catch { return false; } });
  const [imageFailed, setImageFailed] = useState(false);
  const toggleWishlist = () => { const next = !wishlisted; setWishlisted(next); try { localStorage.setItem(`wishlist-${product.id}`, String(next)); } catch { /* best effort */ } };
  const sample = product.source === "mock";
  return <article className="bw-product-card solid-content group">
    <div className="bw-product-image">
      {product.imageUrl && !imageFailed ? <img src={product.imageUrl} alt={product.title} onError={() => setImageFailed(true)} className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.015]" /> : <div className="bw-muted flex flex-col items-center gap-2" aria-label="Product image unavailable"><Package size={32} aria-hidden="true" /><span className="text-xs">Image unavailable</span></div>}
      <button type="button" onClick={toggleWishlist} aria-label={wishlisted ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`} aria-pressed={wishlisted} className="bw-wishlist glass-control glass-control-icon bw-muted absolute right-3 top-3 rounded-full"><Heart size={18} fill={wishlisted ? "currentColor" : "none"} aria-hidden="true" /></button>
      <span className="glass-standard bw-text absolute bottom-3 left-3 rounded-full px-2.5 py-1 text-xs font-semibold">{product.source === "mock" ? "Demo data" : product.source === "shopify_catalog" ? "Shopify Catalog" : product.source}</span>
    </div>
    <div className="flex flex-1 flex-col p-5">
      <p className="bw-muted text-xs font-medium uppercase tracking-wide">Sold by {product.merchant}</p>
      <h3 className="bw-section-title mt-1 line-clamp-2 text-lg leading-6">{product.title}</h3>
      <div className="mt-4 flex items-end justify-between gap-3"><p className={product.price === null ? "bw-muted text-base font-semibold" : "bw-product-price"}>{formatProductPrice(product.price)}</p>{product.originalPrice !== null && product.price !== null && product.originalPrice > product.price && <p className="bw-muted text-right text-xs">Seller's listed earlier price <span className="text-sm line-through">₹{product.originalPrice.toLocaleString("en-IN")}</span></p>}</div>
      {!sample && <div className="bw-muted mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm"><span className="inline-flex items-center gap-1">{product.rating === null ? "Rating unavailable" : <><Star size={14} style={{ color: "var(--bw-warning)" }} fill="currentColor" aria-hidden="true" /> {product.rating.toFixed(1)}{product.reviewCount !== null && ` · ${product.reviewCount.toLocaleString("en-IN")} reviews`}</>}</span>{product.availability && <span style={{ color: "var(--bw-success)" }}>{product.availability}</span>}</div>}
      {Object.keys(product.specifications).length > 0 && <dl className="bw-specs bw-secondary mt-5 grid grid-cols-1 gap-2 pt-4 text-xs">{Object.entries(product.specifications).slice(0, 3).map(([key, value]) => <div key={key} className="flex justify-between gap-3"><dt className="bw-muted capitalize">{key}</dt><dd className="bw-text text-right font-medium">{value}</dd></div>)}</dl>}
      {product.doesNotMatch && <p className="bw-notice bw-notice-warning mt-3 text-xs" role="note">Doesn’t match: {product.doesNotMatch}</p>}
      {product.conditionNote && <p className="bw-notice bw-notice-info mt-3 text-xs" role="note">{product.conditionNote}</p>}
      <ProductExplanation productTitle={product.title} explanation={explanation} />
      <div className="mt-auto flex gap-2 pt-6"><button type="button" onClick={() => onCompare(product)} disabled={compareDisabled && !selected} aria-pressed={selected} className={`bw-btn glass-control glass-control-secondary flex-1 ${selected ? "bw-accent" : ""}`}><Plus size={16} aria-hidden="true" /> {selected ? "Selected" : "Compare"}</button>{!sample && <a href={product.productUrl} target="_blank" rel="noopener noreferrer" className="bw-btn bw-btn-primary glass-control glass-control-primary flex-1">View deal <ExternalLink size={15} aria-hidden="true" /></a>}</div>
      {!sample && <p className="bw-muted mt-3 text-[11px]">Price checked {new Date(product.fetchedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}
    </div>
  </article>;
}
