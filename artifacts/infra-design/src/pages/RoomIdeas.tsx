import { useState } from "react";
import { Link, useSearch } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Heart, Share2, X } from "lucide-react";

interface RoomIdea {
  id: string;
  title: string;
  style: string;
  image: string;
}

const ROOM_IDEAS = {
  living_room: [
    { id: "lr1", title: "Modern Luxury Living Room", style: "Contemporary luxury with grey sofa and marble accents", image: "living-room-1.png" },
    { id: "lr2", title: "Contemporary Teal Design", style: "Bold teal accent wall with comfortable seating", image: "living-room-2.png" },
    { id: "lr3", title: "Scandinavian Minimalist", style: "Light wood and minimalist furniture in hygge style", image: "living-room-3.png" },
  ],
  bedroom: [
    { id: "bd1", title: "Modern Master Bedroom", style: "Contemporary master with accent wall and mood lighting", image: "bedroom-1.png" },
    { id: "bd2", title: "Luxury Bedroom Suite", style: "Elegant design with plush furnishings and premium finishes", image: "bedroom-2.png" },
    { id: "bd3", title: "Minimalist Bedroom", style: "Peaceful and serene minimalist bedroom design", image: "bedroom-3.png" },
  ],
  kitchen: [
    { id: "kt1", title: "Modern White Kitchen", style: "Clean white cabinets with stainless steel appliances", image: "kitchen-1.png" },
    { id: "kt2", title: "Contemporary Grey Kitchen", style: "Grey cabinets with wooden countertops and island", image: "kitchen-2.png" },
    { id: "kt3", title: "Luxury Dark Kitchen", style: "Dark cabinets with marble countertops and premium finishes", image: "kitchen-3.png" },
  ],
};

export default function RoomIdeas() {
  const query = useSearch();
  const roomType = new URLSearchParams(query).get("type") || "living_room";
  const [liked, setLiked] = useState<string[]>([]);
  const [selectedIdea, setSelectedIdea] = useState<RoomIdea | null>(null);
  const [shareFeedback, setShareFeedback] = useState<{ id: string; message: string } | null>(null);

  const ideas = ROOM_IDEAS[roomType as keyof typeof ROOM_IDEAS] || ROOM_IDEAS.living_room;
  const getRoomTitle = () => {
    switch (roomType) {
      case "bedroom":
        return "Bedroom Ideas";
      case "kitchen":
        return "Kitchen Ideas";
      default:
        return "Living Room Ideas";
    }
  };

  const toggleLike = (id: string) => {
    if (liked.includes(id)) {
      setLiked(liked.filter((l) => l !== id));
    } else {
      setLiked([...liked, id]);
    }
  };

  const shareIdea = async (idea: RoomIdea) => {
    const shareData = {
      title: idea.title,
      text: idea.style,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        setShareFeedback({ id: idea.id, message: "Room idea shared." });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${idea.title} — ${idea.style} ${window.location.href}`);
      setShareFeedback({ id: idea.id, message: "Room idea link copied." });
    } catch {
      setShareFeedback({ id: idea.id, message: "Sharing isn't available in this browser." });
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white border-b border-border px-6 py-4 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/marketplace" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ArrowLeft className="w-5 h-5 text-foreground" />
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{getRoomTitle()}</h1>
              <p className="text-sm text-muted-foreground">Get inspired by beautiful room designs</p>
            </div>
          </div>

          {/* Room Type Tabs */}
          <div className="hidden md:flex gap-2">
            <Link
              href="/room-ideas?type=living_room"
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                roomType === "living_room"
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-foreground hover:bg-gray-200"
              }`}
            >
              Living Room
            </Link>
            <Link
              href="/room-ideas?type=bedroom"
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                roomType === "bedroom"
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-foreground hover:bg-gray-200"
              }`}
            >
              Bedroom
            </Link>
            <Link
              href="/room-ideas?type=kitchen"
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                roomType === "kitchen"
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-foreground hover:bg-gray-200"
              }`}
            >
              Kitchen
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-6 py-12">
        <div className="max-w-7xl mx-auto">
          {/* Mobile Room Tabs */}
          <div className="md:hidden mb-6 flex gap-2 overflow-x-auto">
            <Link
              href="/room-ideas?type=living_room"
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                roomType === "living_room"
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-foreground hover:bg-gray-200"
              }`}
            >
              Living Room
            </Link>
            <Link
              href="/room-ideas?type=bedroom"
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                roomType === "bedroom"
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-foreground hover:bg-gray-200"
              }`}
            >
              Bedroom
            </Link>
            <Link
              href="/room-ideas?type=kitchen"
              className={`px-4 py-2 rounded-lg font-medium transition-colors whitespace-nowrap ${
                roomType === "kitchen"
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-foreground hover:bg-gray-200"
              }`}
            >
              Kitchen
            </Link>
          </div>

          {/* Room Ideas Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {ideas.map((idea, i) => (
              <motion.div
                key={idea.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="group"
              >
                <div className="bg-card rounded-2xl overflow-hidden border border-border hover:shadow-xl transition-shadow h-full flex flex-col">
                  {/* Image */}
                  <div className="relative h-72 bg-muted overflow-hidden">
                    <img
                      src={`${import.meta.env.BASE_URL}images/${idea.image}`}
                      alt={idea.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />

                    {/* Overlay Actions */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-4 opacity-0 group-hover:opacity-100">
                      <button
                        onClick={() => toggleLike(idea.id)}
                        className="p-3 bg-white hover:bg-gray-100 rounded-full transition-colors shadow-lg"
                      >
                        <Heart
                          className={`w-6 h-6 ${
                            liked.includes(idea.id)
                              ? "fill-red-500 text-red-500"
                              : "text-gray-600"
                          }`}
                        />
                      </button>
                      <button
                        onClick={() => void shareIdea(idea)}
                        aria-label={`Share ${idea.title}`}
                        className="p-3 bg-white hover:bg-gray-100 rounded-full transition-colors shadow-lg"
                      >
                        <Share2 className="w-6 h-6 text-gray-600" />
                      </button>
                    </div>

                    {/* Badge */}
                    <div className="absolute top-4 left-4 bg-primary text-white text-xs font-bold px-3 py-1.5 rounded-full">
                      Inspiration
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-lg font-bold text-foreground mb-2">{idea.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 flex-1">{idea.style}</p>
                    {shareFeedback?.id === idea.id && (
                      <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">{shareFeedback.message}</p>
                    )}

                    <button
                      onClick={() => setSelectedIdea(idea)}
                      className="w-full px-4 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-semibold hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {selectedIdea && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
              role="dialog"
              aria-modal="true"
              aria-labelledby="room-idea-detail-title"
              onClick={() => setSelectedIdea(null)}
            >
              <div
                className="relative w-full max-w-3xl overflow-hidden rounded-2xl bg-card shadow-2xl"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  onClick={() => setSelectedIdea(null)}
                  aria-label="Close room idea details"
                  className="absolute right-4 top-4 z-10 rounded-full bg-white p-2 shadow hover:bg-gray-100"
                >
                  <X className="h-5 w-5 text-gray-700" />
                </button>
                <img
                  src={`${import.meta.env.BASE_URL}images/${selectedIdea.image}`}
                  alt={selectedIdea.title}
                  className="max-h-[60vh] w-full object-cover"
                />
                <div className="p-6">
                  <p className="mb-2 text-sm font-semibold text-primary">{getRoomTitle()}</p>
                  <h2 id="room-idea-detail-title" className="mb-3 text-2xl font-bold text-foreground">
                    {selectedIdea.title}
                  </h2>
                  <p className="text-muted-foreground">{selectedIdea.style}</p>
                </div>
              </div>
            </div>
          )}

          {/* Call to Action */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-16 bg-gradient-to-r from-primary/10 to-accent/10 rounded-3xl border border-primary/20 p-8 md:p-12 text-center"
          >
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Found Your Style?
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
              Now let's design your dream home. Use our AI-powered design tools to create a floor plan based on your favorite style and dimensions.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Link
                href="/marketplace"
                className="px-6 py-3 rounded-xl bg-white border-2 border-primary text-primary font-semibold hover:bg-primary hover:text-white transition-all"
              >
                Back to Marketplace
              </Link>
              <Link
                href="/upload"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-accent text-white font-semibold hover:shadow-lg hover:shadow-primary/30 transition-all"
              >
                Start Designing Now
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
}
