import { useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ShoppingCart, Search, Heart, Star, ArrowRight, Eye, ChevronRight, ChevronDown, Layers2, Sofa, Factory, Palette, Wrench, FileText, Info, Headphones, User } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { useCart } from "@/contexts/CartContext";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  image: string;
  rating: number;
  inStock: boolean;
}

const ROOM_INSPIRATIONS = [
  { name: "Living Room", image: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&h=300&fit=crop", count: 234 },
  { name: "Bedroom", image: "https://images.unsplash.com/photo-1540932239986-310128078ceb?w=400&h=300&fit=crop", count: 456 },
  { name: "Kitchen", image: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=400&h=300&fit=crop", count: 789 },
];

const FEATURED_PRODUCTS: Product[] = [
  { id: "1", name: "Designer Couch", category: "Furniture", price: 75000, image: `${import.meta.env.BASE_URL}images/product-couch.png`, rating: 4.8, inStock: true },
  { id: "2", name: "Dining Set", category: "Furniture", price: 45000, image: `${import.meta.env.BASE_URL}images/product-dining.png`, rating: 4.6, inStock: true },
  { id: "3", name: "Modern Wall Tiles", category: "Tiles", price: 8500, image: `${import.meta.env.BASE_URL}images/product-tiles.png`, rating: 4.7, inStock: true },
  { id: "4", name: "Gold Pendant Light", category: "Lighting", price: 12000, image: `${import.meta.env.BASE_URL}images/product-light.png`, rating: 4.9, inStock: true },
  { id: "5", name: "Comfort Bed", category: "Furniture", price: 120000, image: `${import.meta.env.BASE_URL}images/product-bed.png`, rating: 4.8, inStock: true },
  { id: "6", name: "Wooden Chairs", category: "Furniture", price: 28000, image: `${import.meta.env.BASE_URL}images/product-chairs.png`, rating: 4.5, inStock: true },
  { id: "7", name: "Storage Cabinet", category: "Furniture", price: 32000, image: `${import.meta.env.BASE_URL}images/product-cabinet.png`, rating: 4.6, inStock: true },
  { id: "8", name: "Decorative Rug", category: "Décor", price: 15000, image: `${import.meta.env.BASE_URL}images/product-rug.png`, rating: 4.7, inStock: false },
];

const PARTNER_BRANDS = [
  { name: "IKEA", logo: "🛋️" },
  { name: "HomeDeco", logo: "🏠" },
  { name: "LuxLiving", logo: "✨" },
  { name: "WoodCrafts", logo: "🪵" },
];

const MENU_SERVICES = [
  {
    icon: <Layers2 className="w-5 h-5 text-primary" />,
    name: "Marble/Tiles",
    subcategories: ["Floor Tiles", "Wall Tiles", "Marble Slabs", "Mosaic & Designer Tiles", "Anti-Skid Tiles"],
  },
  {
    icon: <Sofa className="w-5 h-5 text-amber-600" />,
    name: "Furniture",
    subcategories: ["Sofa & Couch", "Dining Table", "Chairs", "Beds & Mattresses", "Wardrobes & Cabinets", "Study Tables"],
  },
  {
    icon: <Factory className="w-5 h-5 text-slate-600" />,
    name: "Manufacturer",
    subcategories: ["Modular Kitchen", "Aluminium Doors & Windows", "Steel Fabrication", "Precast Panels"],
  },
  {
    icon: <Palette className="w-5 h-5 text-pink-500" />,
    name: "Home Decoration",
    subcategories: ["Wall Art & Paintings", "Decorative Lights", "Curtains & Blinds", "Rugs & Carpets", "Vases & Showpieces"],
  },
  {
    icon: <Wrench className="w-5 h-5 text-green-600" />,
    name: "Home Services",
    subcategories: ["Electrician", "Plumber", "Carpenter", "Painter", "Interior Designer", "Vastu Consultant"],
  },
];

export default function Marketplace() {
  const [, setLocation] = useLocation();
  const { addItem } = useCart();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [wishlistedProductIds, setWishlistedProductIds] = useState<Set<string>>(() => new Set());
  const [showWishlist, setShowWishlist] = useState(false);
  const [menuTab, setMenuTab] = useState<'services' | 'blogs' | 'about' | 'support' | 'account'>('services');
  const [expandedService, setExpandedService] = useState<number | null>(null);
  const productsRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLElement>(null);

  const categories = ["all", "Furniture", "Tiles", "Lighting", "Décor"];

  const filteredProducts = FEATURED_PRODUCTS.filter(
    (p) =>
      (!showWishlist || wishlistedProductIds.has(p.id)) &&
      (selectedCategory === "all" || p.category === selectedCategory) &&
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const scrollToProducts = () => productsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const scrollToSupport = () => {
    setMenuTab("support");
    menuRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const toggleWishlist = (productId: string) => {
    setWishlistedProductIds((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const addToCart = (product: Product) => {
    addItem({
      id: product.id,
      name: product.name,
      price: product.price,
      category: product.category,
      image: product.image,
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 pt-24 pb-16">
        {/* Header with Search */}
        <section className="bg-gradient-to-b from-primary/5 to-transparent px-6 py-12 border-b border-border">
          <div className="max-w-7xl mx-auto">
            <h1 className="text-4xl md:text-5xl font-bold mb-2">ArchAI Marketplace</h1>
            <p className="text-muted-foreground mb-8">Premium materials, furniture & décor for your dream home</p>

            <form
              className="flex gap-4 max-w-md"
              onSubmit={(event) => {
                event.preventDefault();
                setShowWishlist(false);
                scrollToProducts();
              }}
              role="search"
            >
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search furniture, tiles, lighting..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search marketplace products"
                  data-testid="input-marketplace-search"
                  className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <button type="submit" data-testid="button-search-marketplace" className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors">
                Search
              </button>
            </form>
          </div>
        </section>

        {/* Room Inspiration */}
        <section className="px-6 py-16 border-b border-border">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold mb-8">Room Inspiration</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: "Living Room", count: 234, type: "living_room" },
                { name: "Bedroom", count: 456, type: "bedroom" },
                { name: "Kitchen", count: 789, type: "kitchen" },
              ].map((room, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Link
                    href={`/room-ideas?type=${room.type}`}
                    className="group relative h-64 rounded-2xl overflow-hidden cursor-pointer block"
                  >
                    <img
                      src={ROOM_INSPIRATIONS[i]?.image}
                      alt={room.name}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col items-center justify-end p-6 text-center group-hover:from-black/80 transition-colors">
                      <h3 className="text-2xl font-bold text-white">{room.name}</h3>
                      <p className="text-white/70 text-sm">{room.count} ideas</p>
                      <div className="mt-3 px-4 py-2 bg-white/20 backdrop-blur-md text-white text-xs font-semibold rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                        Browse Ideas →
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section ref={productsRef} id="featured-products" className="px-6 py-16 scroll-mt-24">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold">Featured Products</h2>
              <div className="flex gap-2 flex-wrap justify-end">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setShowWishlist(false);
                    }}
                    aria-pressed={!showWishlist && selectedCategory === cat}
                    data-testid={`button-category-${cat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      !showWishlist && selectedCategory === cat
                        ? "bg-primary text-white"
                        : "bg-card border border-border text-muted-foreground hover:border-primary"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setSelectedCategory("all");
                    setShowWishlist((shown) => !shown);
                  }}
                  aria-pressed={showWishlist}
                  data-testid="button-wishlist-filter"
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                    showWishlist
                      ? "bg-primary text-white"
                      : "bg-card border border-border text-muted-foreground hover:border-primary"
                  }`}
                >
                  Saved ({wishlistedProductIds.size})
                </button>
              </div>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredProducts.map((product, i) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-xl transition-shadow"
                  >
                    <div className="relative h-48 bg-muted overflow-hidden">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                      />
                      <button
                        type="button"
                        onClick={() => toggleWishlist(product.id)}
                        aria-label={`${wishlistedProductIds.has(product.id) ? "Remove from" : "Add to"} wishlist: ${product.name}`}
                        aria-pressed={wishlistedProductIds.has(product.id)}
                        data-testid={`button-wishlist-${product.id}`}
                        className="absolute top-3 right-3 p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all"
                      >
                        <Heart className={`w-5 h-5 ${wishlistedProductIds.has(product.id) ? "fill-red-500 text-red-500" : "text-white"}`} />
                      </button>
                      {!product.inStock && (
                        <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                          <span className="text-white font-bold">Out of Stock</span>
                        </div>
                      )}
                    </div>

                    <div className="p-4">
                      <span className="text-xs text-primary font-semibold uppercase">{product.category}</span>
                      <h3 className="text-lg font-bold mt-2 text-foreground">{product.name}</h3>

                      <div className="flex items-center gap-1 my-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-4 h-4 ${i < Math.floor(product.rating) ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                          />
                        ))}
                        <span className="text-xs text-muted-foreground ml-1">({product.rating})</span>
                      </div>

                      <div className="flex items-center justify-between mt-4">
                        <span className="text-2xl font-bold text-foreground">₹{product.price.toLocaleString()}</span>
                      </div>

                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => addToCart(product)}
                          disabled={!product.inStock}
                          className={`flex-1 py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                            product.inStock
                              ? "bg-gradient-to-r from-primary to-accent text-white hover:shadow-lg hover:shadow-primary/30 active:scale-95"
                              : "bg-gray-200 text-gray-400 cursor-not-allowed"
                          }`}
                        >
                          <ShoppingCart className="w-5 h-5" />
                          {product.inStock ? "Add" : "Out"}
                        </button>
                        <button
                          onClick={() => setLocation("/try-in-room")}
                          className="flex-1 py-3 rounded-xl font-semibold bg-teal-50 border-2 border-teal-500 text-teal-600 hover:bg-teal-100 transition-all flex items-center justify-center gap-2"
                        >
                          <Eye className="w-5 h-5" />
                          Try
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">No products found. Try adjusting your search.</p>
              </div>
            )}
          </div>
        </section>

        {/* Menu Section */}
        <section ref={menuRef} className="px-6 py-16 border-b border-border bg-gray-50/50 scroll-mt-24">
          <div className="max-w-3xl mx-auto">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6">
              <Link href="/marketplace" className="flex items-center gap-1.5 text-sm text-primary font-medium hover:underline">
                <ArrowRight className="w-4 h-4 rotate-180" /> Back to Marketplace
              </Link>
            </div>
            <h2 className="text-3xl font-bold mb-6">Menu</h2>

            {/* Tabs */}
            <div className="flex gap-1 border-b border-border mb-6 overflow-x-auto">
              {[
                { id: 'services', label: 'Services', icon: <Wrench className="w-4 h-4" /> },
                { id: 'blogs', label: 'Blogs', icon: <FileText className="w-4 h-4" /> },
                { id: 'about', label: 'About Us', icon: <Info className="w-4 h-4" /> },
                { id: 'support', label: 'Support', icon: <Headphones className="w-4 h-4" /> },
                { id: 'account', label: 'My Account', icon: <User className="w-4 h-4" /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setMenuTab(tab.id as typeof menuTab)}
                  className={`flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                    menuTab === tab.id
                      ? 'border-primary text-primary'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.icon}{tab.label}
                </button>
              ))}
            </div>

            {/* Services Tab */}
            {menuTab === 'services' && (
              <div>
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-4">Our Services</p>
                <div className="space-y-2">
                  {MENU_SERVICES.map((service, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-border overflow-hidden shadow-sm">
                      <button
                        onClick={() => setExpandedService(expandedService === i ? null : i)}
                        className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-gray-100 flex items-center justify-center">
                            {service.icon}
                          </div>
                          <span className="font-semibold text-foreground">{service.name}</span>
                        </div>
                        {expandedService === i
                          ? <ChevronDown className="w-5 h-5 text-muted-foreground transition-transform" />
                          : <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        }
                      </button>
                      {expandedService === i && (
                        <div className="border-t border-border px-5 pb-3">
                          {service.subcategories.map((sub) => (
                            <p key={sub} className="py-3 text-sm text-muted-foreground border-b border-gray-50 last:border-0">
                              {sub}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Blogs Tab */}
            {menuTab === 'blogs' && (
              <div className="space-y-4">
                {[
                  { title: "Top 10 Indian Home Design Trends 2026", date: "Mar 28, 2026", tag: "Design" },
                  { title: "How Vastu Shastra Shapes Modern Indian Homes", date: "Mar 20, 2026", tag: "Vastu" },
                  { title: "Marble vs Vitrified Tiles: A Cost Comparison", date: "Mar 15, 2026", tag: "Materials" },
                  { title: "Building a Home in ₹40L? Here's How", date: "Mar 10, 2026", tag: "Budget" },
                ].map((post, i) => (
                  <div key={i} className="bg-white border border-border rounded-2xl p-5 flex items-start justify-between">
                    <div>
                      <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">{post.tag}</span>
                      <h4 className="font-semibold text-foreground mt-2 mb-1">{post.title}</h4>
                      <p className="text-xs text-muted-foreground">{post.date}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0 mt-1" />
                  </div>
                ))}
              </div>
            )}

            {/* About Us Tab */}
            {menuTab === 'about' && (
              <div className="bg-white border border-border rounded-2xl p-6 space-y-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white font-black text-lg">A</div>
                  <div>
                    <h3 className="font-bold text-lg">ArchAI Marketplace</h3>
                    <p className="text-sm text-muted-foreground">India's AI-powered home design platform</p>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">ArchAI connects Indian homeowners with the best materials, furniture, and home services — all powered by AI that understands Indian architecture, Vastu, and family living patterns.</p>
                <div className="grid grid-cols-3 gap-4 pt-2">
                  {[{ val: "2M+", label: "Blueprints Analyzed" }, { val: "50K+", label: "Happy Families" }, { val: "1200+", label: "Verified Vendors" }].map((stat, i) => (
                    <div key={i} className="text-center p-3 bg-primary/5 rounded-xl">
                      <p className="text-lg font-black text-primary">{stat.val}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Support Tab */}
            {menuTab === 'support' && (
              <div className="bg-white border border-border rounded-2xl p-5">
                <p className="font-semibold text-foreground text-sm mb-1.5">Support information</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Order tracking, return policies, and contact options are not available in this marketplace yet.
                </p>
              </div>
            )}

            {/* My Account Tab */}
            {menuTab === 'account' && (
              <div className="space-y-3">
                {[
                  { icon: <User className="w-5 h-5 text-primary" />, label: "My Profile", desc: "Manage personal info & preferences" },
                  { icon: <ShoppingCart className="w-5 h-5 text-amber-500" />, label: "My Orders", desc: "Track and manage your purchases" },
                  { icon: <Heart className="w-5 h-5 text-red-500" />, label: "Saved Items", desc: "Your wishlist & favourite products" },
                  { icon: <Star className="w-5 h-5 text-yellow-500" />, label: "My Reviews", desc: "Reviews you've written for products" },
                  { icon: <Headphones className="w-5 h-5 text-green-500" />, label: "Help & Support", desc: "Get help with orders or account" },
                ].map((item, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      if (item.label === "Saved Items") {
                        setShowWishlist(true);
                        setSelectedCategory("all");
                        scrollToProducts();
                      } else {
                        setLocation("/login");
                      }
                    }}
                    data-testid={`button-account-${item.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
                    className="w-full text-left bg-white border border-border rounded-2xl px-5 py-4 flex items-center justify-between hover:shadow-md transition-shadow"
                  >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                          {item.icon}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground text-sm">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.desc}</p>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Promo Banner */}
        <section className="px-6 py-16 bg-gradient-to-r from-red-500/10 to-red-600/10 border-y border-red-200/50">
          <div className="max-w-7xl mx-auto text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">UP TO 50% OFF</h2>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">Limited time offer on selected products. Upgrade your home with premium materials at unbeatable prices.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setShowWishlist(false);
                scrollToProducts();
              }}
              data-testid="button-shop-now"
              className="px-8 py-4 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold hover:shadow-xl hover:shadow-red-500/30 transition-all active:scale-95"
            >
              Shop Now
            </button>
          </div>
        </section>

        {/* Partner Brands */}
        <section className="px-6 py-16 border-b border-border">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold mb-12 text-center">Our Partner Brands</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {PARTNER_BRANDS.map((brand, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  className="flex flex-col items-center justify-center p-8 bg-card rounded-2xl border border-border"
                >
                  <div className="text-6xl mb-4">{brand.logo}</div>
                  <p className="text-lg font-semibold text-foreground">{brand.name}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Newsletter */}
        <section className="px-6 py-16">
          <div className="max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold text-center mb-4">Get In Touch</h2>
            <p className="text-center text-muted-foreground">
              Newsletter subscriptions and support contact details are not available yet.
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-foreground text-white py-16 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
              <div>
                <h4 className="font-bold mb-4">Categories</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li><Link href="/room-ideas?type=living_room" className="hover:text-white transition-colors">Living Room</Link></li>
                  <li><Link href="/room-ideas?type=bedroom" className="hover:text-white transition-colors">Bedroom</Link></li>
                  <li><Link href="/room-ideas?type=kitchen" className="hover:text-white transition-colors">Kitchen</Link></li>
                  <li><button type="button" onClick={() => { setSelectedCategory("Lighting"); setShowWishlist(false); scrollToProducts(); }} className="hover:text-white transition-colors">Lighting</button></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Services</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li><span>Free Delivery</span></li>
                  <li><span>Installation</span></li>
                  <li><span>Warranty</span></li>
                  <li><span>Returns</span></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Help</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li><button type="button" onClick={scrollToSupport} className="hover:text-white transition-colors">FAQ</button></li>
                  <li><span>Track Order</span></li>
                  <li><span>Contact Us</span></li>
                  <li><span>Bulk Orders</span></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Contact</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li>Support contact details are not available yet.</li>
                </ul>
              </div>
            </div>
            <div className="border-t border-white/10 pt-8 flex items-center justify-between">
              <p className="text-white/60 text-sm">© 2026 ArchAI Marketplace. All rights reserved.</p>
              <div className="flex gap-4">
                <span className="text-white/60 text-sm">Privacy</span>
                <span className="text-white/60 text-sm">Terms</span>
                <span className="text-white/60 text-sm">Cookies</span>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
