import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ShoppingCart, Search, Heart, Star, ArrowRight, Eye } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";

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
  { id: "1", name: "Designer Couch", category: "Furniture", price: 75000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%238b6f47' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EDesigner Couch%3C/text%3E%3C/svg%3E", rating: 4.8, inStock: true },
  { id: "2", name: "Dining Set", category: "Furniture", price: 45000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%238b4513' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EDining Set%3C/text%3E%3C/svg%3E", rating: 4.6, inStock: true },
  { id: "3", name: "Modern Wall Tiles", category: "Tiles", price: 8500, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%23d3d3d3' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='%23333' text-anchor='middle' dominant-baseline='middle'%3EWall Tiles%3C/text%3E%3C/svg%3E", rating: 4.7, inStock: true },
  { id: "4", name: "Gold Pendant Light", category: "Lighting", price: 12000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%23ffd700' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='%23333' text-anchor='middle' dominant-baseline='middle'%3EPendant Light%3C/text%3E%3C/svg%3E", rating: 4.9, inStock: true },
  { id: "5", name: "Comfort Bed", category: "Furniture", price: 120000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%23a9a9a9' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EComfort Bed%3C/text%3E%3C/svg%3E", rating: 4.8, inStock: true },
  { id: "6", name: "Wooden Chairs", category: "Furniture", price: 28000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%238b7355' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EWooden Chairs%3C/text%3E%3C/svg%3E", rating: 4.5, inStock: true },
  { id: "7", name: "Storage Cabinet", category: "Furniture", price: 32000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%236b4423' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EStorage Cabinet%3C/text%3E%3C/svg%3E", rating: 4.6, inStock: true },
  { id: "8", name: "Decorative Rug", category: "Décor", price: 15000, image: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='250'%3E%3Crect fill='%23ff6b6b' width='300' height='250'/%3E%3Ctext x='50%25' y='50%25' font-size='24' fill='white' text-anchor='middle' dominant-baseline='middle'%3EDecorative Rug%3C/text%3E%3C/svg%3E", rating: 4.7, inStock: false },
];

const PARTNER_BRANDS = [
  { name: "IKEA", logo: "🛋️" },
  { name: "HomeDeco", logo: "🏠" },
  { name: "LuxLiving", logo: "✨" },
  { name: "WoodCrafts", logo: "🪵" },
];

export default function Marketplace() {
  const [, setLocation] = useLocation();
  const [cart, setCart] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");

  const categories = ["all", "Furniture", "Tiles", "Lighting", "Décor"];

  const filteredProducts = FEATURED_PRODUCTS.filter(
    (p) =>
      (selectedCategory === "all" || p.category === selectedCategory) &&
      p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const addToCart = (productId: string) => {
    setCart([...cart, productId]);
    setTimeout(() => {
      alert("✅ Product added to cart!");
    }, 100);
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

            <div className="flex gap-4 max-w-md">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search furniture, tiles, lighting..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <button className="px-6 py-3 bg-primary text-white rounded-xl font-medium hover:bg-primary/90 transition-colors">
                Search
              </button>
            </div>
          </div>
        </section>

        {/* Room Inspiration */}
        <section className="px-6 py-16 border-b border-border">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-3xl font-bold mb-8">Room Inspiration</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {ROOM_INSPIRATIONS.map((room, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="group relative h-64 rounded-2xl overflow-hidden cursor-pointer"
                >
                  <img
                    src={room.image}
                    alt={room.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex flex-col items-center justify-end p-6 text-center">
                    <h3 className="text-2xl font-bold text-white">{room.name}</h3>
                    <p className="text-white/70 text-sm">{room.count} ideas</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section className="px-6 py-16">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-bold">Featured Products</h2>
              <div className="flex gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                      selectedCategory === cat
                        ? "bg-primary text-white"
                        : "bg-card border border-border text-muted-foreground hover:border-primary"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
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
                      <button className="absolute top-3 right-3 p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all">
                        <Heart className="w-5 h-5 text-white" />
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
                          onClick={() => addToCart(product.id)}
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

        {/* Promo Banner */}
        <section className="px-6 py-16 bg-gradient-to-r from-red-500/10 to-red-600/10 border-y border-red-200/50">
          <div className="max-w-7xl mx-auto text-center">
            <h2 className="text-4xl font-bold text-foreground mb-4">UP TO 50% OFF</h2>
            <p className="text-muted-foreground mb-8 max-w-2xl mx-auto">Limited time offer on selected products. Upgrade your home with premium materials at unbeatable prices.</p>
            <button className="px-8 py-4 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-xl font-bold hover:shadow-xl hover:shadow-red-500/30 transition-all active:scale-95">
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
                  className="flex flex-col items-center justify-center p-8 bg-card rounded-2xl border border-border hover:border-primary transition-colors cursor-pointer"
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
            <p className="text-center text-muted-foreground mb-8">Subscribe to our newsletter for exclusive deals and home inspiration.</p>

            <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); alert("✅ Thanks for subscribing!"); }}>
              <input
                type="text"
                placeholder="Your Name"
                className="w-full px-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="tel"
                placeholder="Phone Number"
                className="w-full px-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <input
                type="email"
                placeholder="Email Address"
                className="w-full px-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary"
              />
              <button
                type="submit"
                className="w-full px-6 py-3 bg-gradient-to-r from-primary to-accent text-white rounded-xl font-bold hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95"
              >
                Subscribe
              </button>
            </form>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-foreground text-white py-16 border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
              <div>
                <h4 className="font-bold mb-4">Categories</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li><button className="hover:text-white transition-colors">Living Room</button></li>
                  <li><button className="hover:text-white transition-colors">Bedroom</button></li>
                  <li><button className="hover:text-white transition-colors">Kitchen</button></li>
                  <li><button className="hover:text-white transition-colors">Lighting</button></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Services</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li><button className="hover:text-white transition-colors">Free Delivery</button></li>
                  <li><button className="hover:text-white transition-colors">Installation</button></li>
                  <li><button className="hover:text-white transition-colors">Warranty</button></li>
                  <li><button className="hover:text-white transition-colors">Returns</button></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Help</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li><button className="hover:text-white transition-colors">FAQ</button></li>
                  <li><button className="hover:text-white transition-colors">Track Order</button></li>
                  <li><button className="hover:text-white transition-colors">Contact Us</button></li>
                  <li><button className="hover:text-white transition-colors">Bulk Orders</button></li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold mb-4">Contact</h4>
                <ul className="space-y-2 text-white/70 text-sm">
                  <li>support@archaimarketplace.com</li>
                  <li>+91-1800-123-4567</li>
                  <li>Bangalore, India</li>
                  <li>Mon-Fri: 10AM-6PM IST</li>
                </ul>
              </div>
            </div>
            <div className="border-t border-white/10 pt-8 flex items-center justify-between">
              <p className="text-white/60 text-sm">© 2026 ArchAI Marketplace. All rights reserved.</p>
              <div className="flex gap-4">
                <button className="text-white/60 hover:text-white transition-colors text-sm">Privacy</button>
                <button className="text-white/60 hover:text-white transition-colors text-sm">Terms</button>
                <button className="text-white/60 hover:text-white transition-colors text-sm">Cookies</button>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
