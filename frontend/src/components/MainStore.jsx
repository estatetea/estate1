import { LOGO as BRAND_LOGO } from '@/lib/brand';
import { PolicyFooter } from '@/components/PolicyPage';
import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { ShoppingCart, Thermometer, Plus, Minus, Flame, Snowflake, BookOpen, ArrowRight, ChevronDown } from "lucide-react";
import RecipeModal from "./RecipeModal";
import AccountButton from "./AccountButton";
import { useAccount } from "@/lib/useAccount";
import BossWelcome from "./BossWelcome";
import Testimonials from "./Testimonials";
import { FairyLights, ChristmasBanner, Tree, Holly, festive } from "./Festive";
import { NewYearBanner, GoldLine } from "./NewYear";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "./ui/dropdown-menu";

const API = '/api';

const SLIDE_IMAGES = [
  "https://customer-assets.emergentagent.com/job_tea-estate-store/artifacts/p3gkmb59_WhatsApp%20Image%202026-05-12%20at%2011.03.38%20AM.jpeg",
  "https://customer-assets.emergentagent.com/job_tea-estate-store/artifacts/aq9g7zq6_estate%207.jpg.jpeg",
  "/images/estate-250g-alt.jpg",
  "/images/estate-500g-alt.jpg",
  "https://customer-assets.emergentagent.com/job_tea-estate-store/artifacts/bfjxesqj_estate%205%20insta.png",
  "https://customer-assets.emergentagent.com/job_tea-estate-store/artifacts/scqqgqhb_estate%202.jpg",
  "https://customer-assets.emergentagent.com/job_tea-estate-store/artifacts/bn0sx1sc_estate%201.jpg"
];

const ImageSlideshow = () => {
  const [current, setCurrent] = useState(0);
  const [isAnimating, setIsAnimating] = useState(true);
  const timerRef = useRef(null);

  const next = useCallback(() => {
    setIsAnimating(false);
    setCurrent(prev => (prev + 1) % SLIDE_IMAGES.length);
    // Reset animation after state change
    requestAnimationFrame(() => setIsAnimating(true));
  }, []);

  useEffect(() => {
    timerRef.current = setInterval(next, 6000);
    return () => clearInterval(timerRef.current);
  }, [next]);

  // Ken Burns: alternate between zoom-in and zoom-out + subtle pan for each slide
  const kenBurnsStyles = [
    { from: 'scale(1) translate(0%, 0%)', to: 'scale(1.15) translate(-2%, -1%)' },
    { from: 'scale(1.15) translate(2%, 0%)', to: 'scale(1) translate(0%, 1%)' },
    { from: 'scale(1) translate(0%, 2%)', to: 'scale(1.12) translate(1%, -2%)' },
    { from: 'scale(1.1) translate(-1%, 1%)', to: 'scale(1) translate(1%, 0%)' },
    { from: 'scale(1) translate(1%, -1%)', to: 'scale(1.15) translate(-1%, 1%)' },
    { from: 'scale(1.12) translate(0%, 2%)', to: 'scale(1) translate(-2%, -1%)' },
    { from: 'scale(1) translate(-2%, 0%)', to: 'scale(1.1) translate(2%, 1%)' },
  ];

  return (
    <div className="relative overflow-hidden h-[220px] sm:h-[380px] md:h-[500px] fade-up" data-testid="image-slideshow">
      {SLIDE_IMAGES.map((src, i) => {
        const kb = kenBurnsStyles[i % kenBurnsStyles.length];
        const isActive = current === i;
        return (
          <div
            key={i}
            className="absolute inset-0 transition-opacity duration-[1500ms] ease-in-out"
            style={{ opacity: isActive ? 1 : 0 }}
          >
            <img
              src={src}
              alt={`Estate Tea ${i + 1}`}
              className="w-full h-full object-cover"
              style={{
                transform: isActive && isAnimating ? kb.to : kb.from,
                transition: isActive ? 'transform 6s ease-in-out' : 'none',
              }}
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        );
      })}

      {/* Soft vignette — fades edges into the page */}
      <div className="absolute inset-0 z-[5] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at center, transparent 40%, rgba(10,10,10,0.6) 75%, #0a0a0a 100%)'
        }}
      />
      {/* Top + bottom fade for seamless blending */}
      <div className="absolute inset-x-0 top-0 h-20 sm:h-28 z-[5] pointer-events-none bg-gradient-to-b from-[#0a0a0a] to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-20 sm:h-28 z-[5] pointer-events-none bg-gradient-to-t from-[#0a0a0a] to-transparent" />

      {/* Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2.5 z-10" data-testid="slideshow-dots">
        {SLIDE_IMAGES.map((_, i) => (
          <button
            key={i}
            onClick={() => { setCurrent(i); setIsAnimating(false); requestAnimationFrame(() => setIsAnimating(true)); clearInterval(timerRef.current); timerRef.current = setInterval(next, 6000); }}
            className={`rounded-full transition-all duration-500 ${current === i ? "w-7 h-1.5 bg-[#D4AF37]" : "w-1.5 h-1.5 bg-white/30 hover:bg-white/50"}`}
            data-testid={`slideshow-dot-${i}`}
          />
        ))}
      </div>
    </div>
  );
};

const MainStore = ({ userInfo, weatherData, cart, setCart, navigate }) => {
  const bossHere = !!useAccount().profile?.is_owner;
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [recipeType, setRecipeType] = useState(null);
  const [transitioning, setTransitioning] = useState(false);
  const [largeFont, setLargeFont] = useState(false);

  useEffect(() => {
    document.documentElement.style.fontSize = largeFont ? '20px' : '';
    return () => { document.documentElement.style.fontSize = ''; };
  }, [largeFont]);

  const productRef = useRef(null);

  const [variants, setVariants] = useState([
    { id: "250g", weight: "250 grams", price: 200, in_stock: true },
    { id: "500g", weight: "500 grams", price: 385, in_stock: true }
  ]);

  // Load product config from API (admin-managed)
  useEffect(() => {
    fetch('/api/products')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setVariants(data.map(p => ({
            id: p.product_id,
            weight: p.weight,
            price: p.price,
            in_stock: p.in_stock !== false
          })));
        }
      })
      .catch(() => {});
  }, []);

  const hotRecommendation = "Hot Estate Classic with ginger and honey — perfect for warming up on chilly days";
  const coldRecommendation = "Iced Estate Tea with mint and lime — a refreshing cooler for sunny weather";

  const [addingToCart, setAddingToCart] = useState(false);

  const handleAddToCart = async () => {
    if (!selectedVariant || addingToCart) return;

    const variant = variants.find(v => v.id === selectedVariant);
    if (!variant || !variant.in_stock) return;

    setAddingToCart(true);
    const orderData = {
      customer_name: userInfo.name,
      customer_age: 0,
      customer_place: userInfo.place || "Unknown",
      product_name: "Estate Premium Tea",
      variant: variant.weight,
      price: variant.price,
      quantity: quantity
    };

    try {
      await fetch(`${API}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });
      setCart([orderData]);
      toast.success(`Added ${quantity} item(s) to cart!`);
      setQuantity(1);
      setTransitioning(true);
      setTimeout(() => navigate('checkout'), 600);
    } catch (error) {
      console.error("Error creating order:", error);
      toast.error("Failed to add to cart");
      setAddingToCart(false);
    }
  };

  const incrementQuantity = () => setQuantity(prev => prev + 1);
  const decrementQuantity = () => setQuantity(prev => (prev > 1 ? prev - 1 : 1));

  return (
    <div className="min-h-screen bg-[#0a0a0a] relative">
      {/* Tea leaves background */}
      <div className="fixed inset-0 z-0">
        <img 
          src="https://images.pexels.com/photos/6087517/pexels-photo-6087517.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=1200&w=1920" 
          alt="" 
          className="w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/70 via-[#0a0a0a]/60 to-[#0a0a0a]/90" />
      </div>

      {/* Page exit transition */}
      <div
        className="fixed inset-0 z-[100] bg-[#0a0a0a] pointer-events-none transition-opacity duration-500"
        style={{ opacity: transitioning ? 1 : 0 }}
      />
      
      {/* Header */}
      <header className="glass-surface sticky top-0 z-50 border-b border-white/10 relative">
        <div className="max-w-7xl mx-auto px-2 sm:px-6 py-2 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-1.5 sm:gap-3">
            <img 
              src={BRAND_LOGO} 
              alt="Estate Tea" 
              className="w-9 h-7 sm:w-16 sm:h-12 object-contain"
            />
            <h2 className="hidden sm:flex items-center gap-2 text-xl sm:text-2xl font-light gold-text">Estate Tea{festive() && <Holly className="w-7 h-5" />}</h2>
          </div>

          {/* Nav Dropdowns */}
          <nav className="flex items-center gap-0" data-testid="nav-dropdowns">
            {festive() && <button onClick={() => navigate('collection')} data-testid="nav-christmas"
              className="flex items-center gap-1 px-1.5 py-1 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-sm text-[#f0d58b] hover:text-[#D4AF37] hover:bg-white/5 transition-colors touch-manipulation">
              <Tree className="w-3 h-4 sm:w-3.5 sm:h-[18px]" />Christmas</button>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-0.5 px-1.5 py-1 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-sm text-gray-300 hover:text-[#D4AF37] hover:bg-white/5 transition-colors touch-manipulation" data-testid="categories-dropdown">
                  Collections
                  <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="bg-[#1a1a1a] border-white/10 min-w-[140px]">
                <DropdownMenuItem
                  className="text-gray-200 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer"
                  data-testid="nav-tea"
                  onClick={() => productRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
                >
                  Tea powder
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-gray-200 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer"
                  data-testid="nav-drinks"
                  onClick={() => navigate('drinks')}
                >
                  Bottled drinks
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-gray-200 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer"
                  data-testid="nav-hampers"
                  onClick={() => navigate('collection')}
                >
                  The Christmas Collection
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-0.5 px-1.5 py-1 sm:px-3 sm:py-2 rounded-lg text-[11px] sm:text-sm text-gray-300 hover:text-[#D4AF37] hover:bg-white/5 transition-colors touch-manipulation" data-testid="services-dropdown">
                  Services
                  <ChevronDown className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="bg-[#1a1a1a] border-white/10 min-w-[160px]">
                <DropdownMenuItem
                  className="text-gray-200 hover:text-[#D4AF37] focus:text-[#D4AF37] focus:bg-white/5 cursor-pointer"
                  data-testid="nav-wedding-favours"
                  onClick={() => toast("Wedding Favours — Coming Soon!", { description: "Custom tea hampers for your special day." })}
                >
                  Wedding Favours
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-4">
            {!bossHere && <p className="text-xs sm:text-sm text-gray-400 hidden md:block">Welcome, {userInfo.name}</p>}
            <AccountButton />
            <button
              onClick={() => setLargeFont(f => !f)}
              className={`px-2 py-1 rounded-lg text-xs font-medium border transition-all touch-manipulation ${
                largeFont
                  ? 'border-[#D4AF37] text-[#D4AF37] bg-[#D4AF37]/10'
                  : 'border-white/15 text-gray-400 hover:text-[#D4AF37] hover:border-[#D4AF37]/30'
              }`}
              data-testid="font-size-toggle"
              title={largeFont ? "Normal text" : "Larger text"}
            >
              <span className="text-[10px]">A</span><span className="text-sm">A</span>
            </button>
            <button 
              onClick={() => navigate('cart')}
              className="relative hover:scale-110 active:scale-95 transition-transform touch-manipulation" 
              data-testid="cart-icon-button"
            >
              <ShoppingCart className="w-5 h-5 sm:w-6 sm:h-6 text-[#D4AF37]" />
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#D4AF37] text-black text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
        {festive() && <div className="et-ribbon" />}
        <FairyLights />
        <GoldLine />
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-12 relative z-10">

        {bossHere && <BossWelcome navigate={navigate} />}

        <section id="discover-tea" aria-label="Discover Estate Tea" className="scroll-mt-24">
        {/* The Christmas Collection, first thing in the shop (25 Nov to 6 Jan) */}
        <ChristmasBanner navigate={navigate} />
        <NewYearBanner onShop={() => productRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })} />

        {/* Image Slideshow */}
        <div className="mb-8 sm:mb-12">
          <ImageSlideshow />
        </div>

        {/* Weather-based Recommendation (location granted) */}
        {weatherData && (
          <div className="card-surface rounded-2xl p-4 sm:p-6 md:p-8 mb-8 sm:mb-12 fade-up" data-testid="weather-card">
            <div className="flex flex-col gap-4 sm:gap-6">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="bg-[#D4AF37]/10 p-3 rounded-xl">
                    <Thermometer className="w-6 h-6 text-[#D4AF37]" />
                  </div>
                  <div>
                    <h3 className="text-xl sm:text-2xl md:text-3xl font-light text-white">{weatherData.place}</h3>
                    <span className="text-xs uppercase tracking-widest text-gray-400">{weatherData.condition}</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-4xl sm:text-5xl md:text-6xl font-light gold-text block" data-testid="temperature-display">
                    {weatherData.temperature}°
                  </span>
                </div>
              </div>

              <p className="text-sm sm:text-base text-gray-300 leading-relaxed font-light" data-testid="weather-greeting">
                {weatherData.temperature < 20
                  ? `We notice it's quite cool where you are, ${userInfo.name}. Here's something to warm you up.`
                  : weatherData.temperature < 28
                    ? `It feels pretty pleasant in ${weatherData.place} right now, ${userInfo.name}. Here's what we'd suggest.`
                    : `It's quite warm where you are, ${userInfo.name}. Here's our pick to help you cool down.`
                }
              </p>
              
              <div className="bg-[#D4AF37]/10 p-4 sm:p-5 rounded-xl border border-[#D4AF37]/30">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-[#D4AF37]"></div>
                    <p className="text-xs sm:text-sm uppercase tracking-[0.15em] text-[#D4AF37] font-medium">Our suggestion for you</p>
                  </div>
                  <button
                    onClick={() => setRecipeType(weatherData.temperature < 25 ? "hot" : "cold")}
                    data-testid="recipe-button-weather"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/40 text-[#D4AF37] text-xs sm:text-sm transition-colors touch-manipulation"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Recipe
                  </button>
                </div>
                <p className="text-base sm:text-lg leading-relaxed text-white font-light" data-testid="tea-recommendation">
                  {weatherData.tea_recommendation}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Both options (location denied) */}
        {!weatherData && (
          <div className="mb-6 sm:mb-12 fade-up" data-testid="tea-options-section">
            <div className="text-center mb-4 sm:mb-8">
              <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-gray-400 mb-1">What are you in the mood for?</p>
              <h3 className="text-xl sm:text-3xl font-light gold-text">Choose Your Preparation</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-6">
              <div className="card-surface rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/10 hover:border-[#D4AF37]/30 transition-colors" data-testid="hot-tea-option">
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4 pb-3 sm:pb-4 border-b border-white/10">
                  <div className="bg-orange-500/10 p-2 sm:p-3 rounded-xl">
                    <Flame className="w-5 h-5 sm:w-6 sm:h-6 text-orange-400" />
                  </div>
                  <div>
                    <h4 className="text-lg sm:text-xl font-light text-white">Hot Tea</h4>
                    <span className="text-xs uppercase tracking-widest text-gray-400">For cold weather</span>
                  </div>
                </div>
                <p className="text-sm sm:text-base text-gray-300 leading-relaxed mb-4" data-testid="hot-tea-recommendation">
                  {hotRecommendation}
                </p>
                <button
                  onClick={() => setRecipeType("hot")}
                  data-testid="recipe-button-hot"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/30 text-[#D4AF37] text-sm transition-colors touch-manipulation w-full justify-center"
                >
                  <BookOpen className="w-4 h-4" />
                  View Recipe
                </button>
              </div>

              <div className="card-surface rounded-xl sm:rounded-2xl p-4 sm:p-6 border border-white/10 hover:border-[#D4AF37]/30 transition-colors" data-testid="cold-tea-option">
                <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4 pb-3 sm:pb-4 border-b border-white/10">
                  <div className="bg-cyan-500/10 p-2 sm:p-3 rounded-xl">
                    <Snowflake className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-400" />
                  </div>
                  <div>
                    <h4 className="text-lg sm:text-xl font-light text-white">Iced Tea</h4>
                    <span className="text-xs uppercase tracking-widest text-gray-400">For warm weather</span>
                  </div>
                </div>
                <p className="text-sm sm:text-base text-gray-300 leading-relaxed mb-4" data-testid="cold-tea-recommendation">
                  {coldRecommendation}
                </p>
                <button
                  onClick={() => setRecipeType("cold")}
                  data-testid="recipe-button-cold"
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/30 text-[#D4AF37] text-sm transition-colors touch-manipulation w-full justify-center"
                >
                  <BookOpen className="w-4 h-4" />
                  View Recipe
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Recipe Modal */}
        {recipeType && (
          <RecipeModal type={recipeType} onClose={() => setRecipeType(null)} />
        )}

        </section>

        {/* Shop: packet size and quantity */}
        <section id="shop-tea" aria-label="Choose tea packet size and quantity" className="scroll-mt-24">
        {/* Product Section */}
        <div ref={productRef} className="max-w-lg mx-auto mb-8 sm:mb-16 fade-up" data-testid="product-section">
          <div className="text-center mb-5 sm:mb-10">
            <p className="text-[10px] sm:text-xs uppercase tracking-[0.2em] text-gray-400 mb-1 sm:mb-3">Premium Collection</p>
            <h1 className="text-2xl sm:text-4xl font-light tracking-tight mb-2 sm:mb-4" data-testid="product-name">Estate Premium Tea</h1>
            <p className="text-sm sm:text-base leading-relaxed text-gray-400">
              Carefully selected tea leaves from the finest estates, offering a rich and aromatic experience.
            </p>
          </div>

          {/* Variant Selection */}
          <div className="mb-6 sm:mb-8">
            <p className="text-xs sm:text-sm uppercase tracking-[0.15em] text-gray-300 mb-3 sm:mb-4 text-center">Select Size</p>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {variants.map((variant) => (
                <button
                  key={variant.id}
                  data-testid={`variant-${variant.id}`}
                  onClick={() => variant.in_stock && setSelectedVariant(variant.id)}
                  disabled={!variant.in_stock}
                  className={`p-4 sm:p-6 rounded-xl border transition-all duration-300 touch-manipulation text-center relative ${
                    !variant.in_stock
                      ? 'border-white/5 opacity-50 cursor-not-allowed'
                      : selectedVariant === variant.id
                        ? 'border-[#D4AF37] bg-[#D4AF37]/5 active:scale-[0.97]'
                        : 'border-white/10 hover:border-white/25 active:scale-[0.97]'
                  }`}
                >
                  <p className="text-lg sm:text-2xl font-light mb-1 sm:mb-2">{variant.weight}</p>
                  <p className="text-lg sm:text-xl gold-text">₹{variant.price}</p>
                  {!variant.in_stock && (
                    <p className="text-[10px] uppercase tracking-wider text-red-400 mt-2">Out of Stock</p>
                  )}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-500 text-center mt-2" data-testid="gst-note">Prices exclusive of 5% GST (CGST 2.5% + SGST 2.5%)</p>
          </div>

          {/* Quantity Selector */}
          <div className="mb-6 sm:mb-8">
            <p className="text-xs sm:text-sm uppercase tracking-[0.15em] text-gray-300 mb-3 sm:mb-4 text-center">Quantity</p>
            <div className="flex items-center gap-4 justify-center">
              <button
                data-testid="decrease-quantity-button"
                onClick={decrementQuantity}
                disabled={quantity <= 1}
                className="border border-white/15 hover:border-[#D4AF37] active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed p-3 rounded-xl transition-all touch-manipulation"
              >
                <Minus className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </button>
              <span data-testid="quantity-display" className="text-2xl sm:text-3xl font-light w-16 text-center">{quantity}</span>
              <button
                data-testid="increase-quantity-button"
                onClick={incrementQuantity}
                className="border border-white/15 hover:border-[#D4AF37] active:scale-95 p-3 rounded-xl transition-all touch-manipulation"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </button>
            </div>
          </div>

          {/* Add to Cart Button */}
          <button
            data-testid="add-to-cart-button"
            onClick={handleAddToCart}
            disabled={!selectedVariant}
            className="w-full flex items-center justify-center gap-3 bg-[#D4AF37] hover:bg-[#c5a030] active:bg-[#b89528] disabled:bg-gray-700 disabled:text-gray-500 disabled:cursor-not-allowed text-black font-light uppercase tracking-[0.2em] py-3.5 sm:py-4 rounded-xl transition-all text-sm sm:text-base touch-manipulation active:scale-[0.98]"
          >
            {selectedVariant ? (
              <>
                <span>Add to Cart — ₹{Math.round((variants.find(v => v.id === selectedVariant)?.price || 0) * quantity * 1.05)}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            ) : "Select a size"}
          </button>
        </div>

        </section>
        {/* Our tea drinks (the owner, 31 Dec): Wine Infused Tea and Lychee Tea, bought on their own page (the collection checkout). */}
        <section aria-label="Bottled drinks" className="max-w-lg mx-auto mb-10 sm:mb-16 fade-up">
          <button type="button" onClick={() => navigate('drinks')} data-testid="drinks-card"
            className="card-surface group w-full rounded-2xl p-5 sm:p-6 text-left transition-transform hover:-translate-y-0.5">
            <p className="text-[11px] uppercase tracking-[.3em] text-[#D4AF37]">Also from Estate Tea</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-light">Bottled drinks</h2>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/[.03] p-3"><p className="text-lg">🍷 Wine Infused Tea</p><p className="text-xs text-gray-400 mt-1">375 ml · ₹190 incl. GST</p></div>
              <div className="rounded-xl border border-white/10 bg-white/[.03] p-3"><p className="text-lg">🍹 Lychee Tea</p><p className="text-xs text-gray-400 mt-1">375 ml · ₹150 incl. GST</p></div>
            </div>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm text-[#D4AF37]">See the bottled drinks <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">→</span></span>
          </button>
        </section>

        <section id="estate-story" aria-label="Estate Tea testimonials and story" className="scroll-mt-24">
        {/* Testimonials Section */}
        <div className="mb-12 sm:mb-16">
          <Testimonials />
        </div>

        {/* About Section */}
        <div className="card-surface rounded-2xl p-6 sm:p-8 md:p-12 fade-up" data-testid="about-section">
          <div className="max-w-3xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-light mb-4 sm:mb-6 gold-text">Our Story</h2>
            <div className="h-px bg-gradient-to-r from-transparent via-[#D4AF37] to-transparent mb-6 sm:mb-8"></div>
            <p className="text-sm sm:text-base md:text-lg leading-relaxed text-gray-300">
              We're excited to share that our family-run venture, Estate Tea, is now open for orders! Our teas are from the misty hills of Nilgiris, bringing fresh, flavourful, feel-good cups straight to your home. Every cup carries a little love from our family to yours.
            </p>
            <div className="mt-6 sm:mt-8 flex items-center justify-center gap-2 text-xs sm:text-sm text-gray-400">
              <span className="w-8 sm:w-12 h-px bg-[#D4AF37]"></span>
              <span className="uppercase tracking-[0.2em]">Nilgiris, India</span>
              <span className="w-8 sm:w-12 h-px bg-[#D4AF37]"></span>
            </div>
          </div>
        </div>
        </section>
      </main>
      <PolicyFooter />
    </div>
  );
};

export default MainStore;
