import { ArrowUpRight, Check, Heart, Plus, Star } from "lucide-react";
import { useState } from "react";
import type { Product, RecommendationProductExplanation } from "@buywise/contracts";
import { ProductExplanation } from "../explanations";
import { CategoryIcon } from "./CategoryIcon";
import { SampleTag } from "./SampleTag";
import { formatProductPrice } from "./productDisplay";

interface ProductCardProps {
  product: Product;
  selected: boolean;
  compareDisabled: boolean;
  onCompare: (product: Product) => void;
  explanation?: RecommendationProductExplanation | null;
  /** "top" and "value" are the two highlighted cards; "row" lines up under the others. */
  variant?: "top" | "value" | "row";
  label?: string;
  /** How far this is above the maximum, for the options a little over budget. */
  overBudget?: number;
}

export function ProductCard({ product, selected, compareDisabled, onCompare, explanation = null, variant = "row", label, overBudget }: ProductCardProps) {
  const [saved, setSaved] = useState(() => { try { return localStorage.getItem(`wishlist-${product.id}`) === "true"; } catch { return false; } });
  const [imageFailed, setImageFailed] = useState(false);
  const toggleSaved = () => { const next = !saved; setSaved(next); try { localStorage.setItem(`wishlist-${product.id}`, String(next)); } catch { /* best effort */ } };
  const sample = product.source === "mock";
  const specifications = Object.entries(product.specifications).slice(0, 6);

  return <article className={`bw-product-card bw-card-${variant}`}>
    <div className="bw-picture">
      {product.imageUrl && !imageFailed ? <img src={product.imageUrl} alt="" onError={() => setImageFailed(true)} /> : <CategoryIcon text={`${product.title} ${product.category ?? ""}`} size={variant === "top" ? 132 : variant === "value" ? 72 : 44} />}
    </div>
    <div className="bw-card-main">
      {label && <p className="bw-badge">{label}</p>}
      <h3>{product.title}<SampleTag product={product} /></h3>
      {!sample && <p className="bw-card-source">Sold by {product.merchant} · {product.source === "shopify_catalog" ? "Shopify Catalog" : product.source}</p>}
      {product.doesNotMatch && <p className="bw-mismatch">Doesn’t match: {product.doesNotMatch}</p>}
      {product.conditionNote && <p className="bw-mismatch">{product.conditionNote}</p>}
      {overBudget !== undefined && <p className="bw-mismatch">{formatProductPrice(overBudget)} over your budget</p>}
      <ProductExplanation short={variant === "row"} explanation={explanation} lead={variant === "value" ? product.bestValue : undefined} />
      {!sample && <p className="bw-card-source">{product.rating === null ? "Rating unavailable" : <><Star size={13} fill="currentColor" aria-hidden="true" className="inline" /> {product.rating.toFixed(1)}{product.reviewCount !== null && ` · ${product.reviewCount.toLocaleString("en-IN")} reviews`}</>}{product.availability && ` · ${product.availability}`}</p>}
    </div>
    {specifications.length > 0 && <dl className="bw-specs">{specifications.map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>}
    <div className="bw-card-side">
      <p className={product.price === null ? "bw-price-missing" : "bw-price"}>{formatProductPrice(product.price)}</p>
      {product.originalPrice !== null && product.price !== null && product.originalPrice > product.price && <p className="bw-card-source">Seller's listed earlier price <s>₹{product.originalPrice.toLocaleString("en-IN")}</s></p>}
      <div className="bw-card-actions">
        <button type="button" onClick={() => onCompare(product)} disabled={compareDisabled && !selected} aria-pressed={selected} aria-label={selected ? `Selected: ${product.title}` : `Compare ${product.title}`} className="bw-btn bw-btn-secondary">{selected ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{selected ? "Selected" : "Compare"}</button>
        {!sample && <a href={product.productUrl} target="_blank" rel="noopener noreferrer" className="bw-btn bw-btn-primary">View deal <ArrowUpRight size={15} aria-hidden="true" /></a>}
        <button type="button" onClick={toggleSaved} aria-label={saved ? `Remove ${product.title} from wishlist` : `Add ${product.title} to wishlist`} aria-pressed={saved} className="bw-icon-btn"><Heart size={18} fill={saved ? "currentColor" : "none"} aria-hidden="true" /></button>
      </div>
      {!sample && <p className="bw-card-source">Price checked {new Date(product.fetchedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>}
    </div>
  </article>;
}
