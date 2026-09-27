import { useState, useRef } from "react";
import { Link } from "wouter";
import { Upload, RotateCcw, ShoppingCart } from "lucide-react";
import { useCart } from "@/contexts/CartContext";

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
}

const SAMPLE_PRODUCTS: Product[] = [
  {
    id: "1",
    name: "Modern Gray Sofa",
    price: 75000,
    image: `${import.meta.env.BASE_URL}images/product-couch.png`
  },
  {
    id: "2",
    name: "Wooden Dining Set",
    price: 45000,
    image: `${import.meta.env.BASE_URL}images/product-dining.png`
  },
  {
    id: "3",
    name: "Comfort Bed Frame",
    price: 120000,
    image: `${import.meta.env.BASE_URL}images/product-bed.png`
  },
];

export default function TryInRoom() {
  const [roomImage, setRoomImage] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product>(SAMPLE_PRODUCTS[0]);
  const [isProductPlaced, setIsProductPlaced] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { addItem } = useCart();

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setRoomImage(event.target?.result as string);
        setIsProductPlaced(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleReset = () => {
    setRoomImage(null);
    setIsProductPlaced(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white px-6 py-4 border-b border-gray-200">
        <Link href="/marketplace" className="text-teal-500 font-semibold text-sm hover:text-teal-600 transition-colors flex items-center gap-1">
          ← Back to Marketplace
        </Link>
      </header>

      <main className="flex-1 px-6 py-12">
        <div className="max-w-6xl mx-auto">
          {/* Title */}
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Try in Your Room</h1>
          <p className="text-gray-600 mb-8">Visualize how this product looks in your space</p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Side - Room Visualization */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-2xl p-6 border border-gray-200">
                {/* Upload Section */}
                <div className="flex gap-3 mb-6">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-3 bg-teal-500 hover:bg-teal-600 text-white rounded-xl font-semibold transition-colors"
                  >
                    <Upload className="w-5 h-5" />
                    Upload Room Photo
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold transition-colors"
                  >
                    <RotateCcw className="w-5 h-5" />
                    Reset
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                {/* Room Preview */}
                <div className="relative bg-gray-100 rounded-2xl overflow-hidden h-96 flex items-center justify-center">
                  {roomImage ? (
                    <>
                      <img src={roomImage} alt="Your room" className="w-full h-full object-cover" />
                      {isProductPlaced && (
                        <img
                          src={selectedProduct.image}
                          alt={`${selectedProduct.name} preview in your room`}
                          className="absolute bottom-4 left-1/2 w-2/5 max-h-3/5 -translate-x-1/2 object-contain drop-shadow-xl"
                        />
                      )}
                    </>
                  ) : (
                    <div className="text-center">
                      <p className="text-gray-500 font-medium">Upload a photo of your room to visualize the product</p>
                    </div>
                  )}
                </div>

                {/* Instructions */}
                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-xl text-sm text-gray-700">
                  <p className="font-semibold text-blue-900 mb-2">💡 Tip:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Upload a clear photo of your room</li>
                    <li>Select the product you want to visualize</li>
                    <li>Click "Place in Room" to overlay a product preview</li>
                    <li>Add the selected product to your current cart if you like it</li>
                  </ol>
                </div>
              </div>
            </div>

            {/* Right Side - Product Panel */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl p-6 border border-gray-200 sticky top-28">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Selected Product</h3>

                {/* Product Image */}
                <div className="h-48 bg-gray-100 rounded-xl overflow-hidden mb-4">
                  <img
                    src={selectedProduct.image}
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Product Info */}
                <h4 className="text-lg font-bold text-gray-900 mb-2">{selectedProduct.name}</h4>
                <p className="text-2xl font-bold text-teal-500 mb-4">₹{selectedProduct.price.toLocaleString()}</p>

                {/* Action Button */}
                <button
                  onClick={() => setIsProductPlaced(true)}
                  disabled={!roomImage}
                  className="w-full px-4 py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-xl font-semibold transition-colors mb-4"
                  title={!roomImage ? "Upload a room photo before placing a product" : undefined}
                >
                  {isProductPlaced ? "Update Product Preview" : "Place in Room"}
                </button>
                {!roomImage && <p className="mb-4 text-xs text-gray-500">Upload a room photo to place a product preview.</p>}

                {/* Similar Products */}
                <div className="border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-bold text-gray-900 mb-3">Find Similar</h4>
                  <div className="space-y-2">
                    {SAMPLE_PRODUCTS.map((product) => (
                      <button
                        key={product.id}
                        onClick={() => setSelectedProduct(product)}
                        className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                          selectedProduct.id === product.id
                            ? "border-teal-500 bg-teal-50"
                            : "border-gray-200 bg-gray-50 hover:border-gray-300"
                        }`}
                      >
                        <p className="text-sm font-medium text-gray-900">{product.name}</p>
                        <p className="text-xs text-teal-500 font-semibold">₹{product.price.toLocaleString()}</p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Add to Cart */}
                <button
                  onClick={() =>
                    addItem({
                      id: selectedProduct.id,
                      name: selectedProduct.name,
                      price: selectedProduct.price,
                      category: "Furniture",
                      image: selectedProduct.image,
                    })
                  }
                  className="w-full mt-4 px-4 py-3 border-2 border-teal-500 text-teal-500 hover:bg-teal-50 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-5 h-5" />
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
